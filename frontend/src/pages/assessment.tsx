import { useEffect, useMemo, useState } from 'react';
import Card from '@/components/ui/Card';
import { api } from '@/lib/api';
import { useApp } from '@/context/AppContext';
import Link from 'next/link';

type QA = { id: number; skill?: string; prompt: string; choices: string[] };

export default function AssessmentPage(){
  const { profile, addToast, providerConfig } = useApp();
  const [loading, setLoading] = useState(true);
  const [assessments, setAssessments] = useState<Array<{ id: number; name: string; role?: string }>>([]);
  const [selectedId, setSelectedId] = useState<number | undefined>(undefined);
  const [questions, setQuestions] = useState<QA[]>([]);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [adaptiveMode, setAdaptiveMode] = useState(false);
  const [result, setResult] = useState<{ score: number; perSkill?: Record<string, number>; results?: Array<{ idx: number; correctIndex: number; isCorrect: boolean; explanation: string }> } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [provider, setProvider] = useState<string>('ollama');
  const [model, setModel] = useState<string>('gemma3:1b');
  const canSubmit = useMemo(() => questions.length > 0 && Object.keys(answers).length === questions.length, [questions, answers]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const list = await api.listAssessments();
        if (!mounted) return;
        setAssessments(list);
        if (list[0]?.id) setSelectedId(list[0].id);
      } catch {}
      setLoading(false);
    })();
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (adaptiveMode) return; // handled separately
      if (!selectedId) { setQuestions([]); return; }
      setLoading(true);
      try {
        const a = await api.getAssessment(selectedId);
        if (!mounted) return;
        setQuestions(a.questions || []);
        setAnswers({});
      } catch {}
      setLoading(false);
    })();
    return () => { mounted = false; };
  }, [selectedId, adaptiveMode]);

  const generateAdaptive = async () => {
    if (!profile?.id) { addToast({ type: 'error', message: 'Create a profile first' }); return; }
    setAdaptiveMode(true);
    setLoading(true);
    try {
      const a = await api.generateAdaptiveAssessment(profile.id, 10, { provider, model, openaiApiKey: provider==='openai' ? providerConfig.openaiApiKey : undefined, anthropicApiKey: provider==='anthropic' ? providerConfig.anthropicApiKey : undefined, ollamaUrl: provider==='ollama' ? providerConfig.ollamaUrl : undefined });
      setQuestions(a.questions || []);
      setAnswers({});
      setResult(null);
      addToast({ type: 'info', message: `Adaptive assessment generated (${(a.questions||[]).length} questions).` });
    } catch (e: any) {
      addToast({ type: 'error', message: e?.message || 'Failed to generate adaptive assessment' });
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async () => {
    try {
      if (!profile?.id) { addToast({ type: 'error', message: 'Please create/save your profile first.' }); return; }
      setSubmitting(true);
      const payload = questions.map(q => ({ id: q.id, choiceIndex: answers[q.id] }));
      if (adaptiveMode) {
        const res = await api.gradeAdaptiveAssessment(profile.id, questions, payload, { provider, model, openaiApiKey: provider==='openai' ? providerConfig.openaiApiKey : undefined, anthropicApiKey: provider==='anthropic' ? providerConfig.anthropicApiKey : undefined, ollamaUrl: provider==='ollama' ? providerConfig.ollamaUrl : undefined });
        setResult({ score: res.score, perSkill: res.perSkillScores, results: res.results });
        addToast({ type: 'success', message: `Adaptive score ${res.score}%` });
      } else {
        if (!selectedId) return;
        const res = await api.submitAssessment(profile.id, selectedId, payload);
        setResult({ score: res.score, perSkill: res.skillScores });
        addToast({ type: 'success', message: `Assessment submitted • Score ${res.score}%` });
      }
    } catch (e: any) {
      const msg = e?.response?.data?.error || e?.message || 'Failed to submit assessment';
      addToast({ type: 'error', message: msg });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Skill Assessment</h1>
        <Link href="/dashboard" className="px-3 py-1.5 border rounded-md">Back to Dashboard</Link>
      </div>
      <Card>
        {loading ? (
          <div className="space-y-2">
            <div className="h-6 w-48 bg-slate-200 animate-pulse rounded" />
            <div className="h-24 w-full bg-slate-200 animate-pulse rounded" />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-2">
                <label className="text-sm text-slate-700">Static Assessment</label>
                <select className="border rounded-md px-2 py-1" value={selectedId} onChange={e=>{ setAdaptiveMode(false); setSelectedId(Number(e.target.value)); }}>
                  {assessments.map(a => (
                    <option key={a.id} value={a.id}>{a.name}{a.role ? ` — ${a.role}` : ''}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-sm text-slate-700">Provider</label>
                <select className="border rounded-md px-2 py-1" value={provider} onChange={e=>setProvider(e.target.value)}>
                  <option value="ollama">Ollama</option>
                  <option value="openai">OpenAI</option>
                  <option value="anthropic">Anthropic</option>
                </select>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-sm text-slate-700">Model</label>
                <input className="border rounded-md px-2 py-1" value={model} onChange={e=>setModel(e.target.value)} placeholder="e.g., gemma3:1b" />
              </div>
              <button onClick={generateAdaptive} className="px-3 py-1.5 border rounded-md">Generate Adaptive (Model)</button>
            </div>

            {questions.length > 0 ? (
              <div className="space-y-4">
                {result && (
                  <div className="border rounded-md p-3 bg-green-50">
                    <p className="font-semibold">Test Result</p>
                    <p className="text-sm">Score: <span className="font-medium">{result.score}%</span></p>
                    {result.perSkill && (
                      <div className="mt-2 text-sm">
                        <p className="font-medium">Per-skill levels</p>
                        <ul className="list-disc ml-5">
                          {Object.entries(result.perSkill).sort((a,b)=> (a[1] as number)-(b[1] as number)).map(([k,v]) => (
                            <li key={k}>{k}: {v}%</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
                {questions.map((q, idx) => (
                  <div key={q.id} className="border rounded-md p-3">
                    <p className="font-medium mb-2">{idx + 1}. {q.prompt}</p>
                    {result?.results && result.results[idx] && (
                      <div className="text-xs mb-2">
                        <span className={`px-2 py-0.5 rounded ${result.results[idx].isCorrect ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                          {result.results[idx].isCorrect ? 'Correct' : 'Incorrect'}
                        </span>
                        <span className="ml-2 text-slate-600">{result.results[idx].explanation}</span>
                      </div>
                    )}
                    {Array.isArray(q.choices) && q.choices.length > 0 ? (
                      <div className="space-y-1">
                        {q.choices.map((c, i) => (
                          <label key={i} className="flex items-center gap-2 text-sm">
                            <input type="radio" name={`q-${idx}`} value={i} checked={answers[q.id] === i} onChange={()=>setAnswers(prev=>({ ...prev, [q.id]: i }))} />
                            <span>{String(c)}</span>
                          </label>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-500">This question has no choices. Please regenerate the assessment.</p>
                    )}
                  </div>
                ))}
                <button disabled={!canSubmit || submitting} onClick={onSubmit} className="px-4 py-2 bg-primary text-white rounded-md disabled:opacity-60">{submitting ? 'Submitting…' : 'Submit Test'}</button>
              </div>
            ) : (
              <p className="text-slate-600">This assessment has no questions.</p>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
