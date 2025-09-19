import { useState } from 'react';
import Card from '@/components/ui/Card';
import { api } from '@/lib/api';
import { useApp } from '@/context/AppContext';
import Link from 'next/link';

export default function AdminPage(){
  const { addToast } = useApp();

  // Skill form
  const [skillKey, setSkillKey] = useState('');
  const [skillName, setSkillName] = useState('');

  // Resource form
  const [res, setRes] = useState({ skillKey: '', url: '', title: '', type: '', provider: '', level: '', rating: 5, free: true, duration_min: 0 });

  // Assessment form
  const [assessName, setAssessName] = useState('');
  const [assessRole, setAssessRole] = useState('');
  const [assessId, setAssessId] = useState<number | undefined>(undefined);

  // Questions bulk
  const [questionsText, setQuestionsText] = useState('[\n  { "skill": "javascript", "prompt": "Which is NOT a primitive?", "choices": ["string","number","boolean","array"], "correctIndex": 3 }\n]');

  const onUpsertSkill = async () => {
    try {
      const out = await api.adminUpsertSkill(skillKey.trim(), skillName.trim());
      addToast({ type: 'success', message: `Skill saved (id ${out.id})` });
      await api.logEvent('admin_skill_upsert', { key: skillKey });
    } catch (e: any) {
      addToast({ type: 'error', message: e?.message || 'Failed to upsert skill' });
    }
  };

  const onUpsertResource = async () => {
    try {
      const payload = { ...res, rating: Number(res.rating) || undefined, duration_min: Number(res.duration_min) || undefined } as any;
      const out = await api.adminUpsertResource(payload);
      addToast({ type: 'success', message: `Resource saved (id ${out.id})` });
      await api.logEvent('admin_resource_upsert', { skillKey: res.skillKey, url: res.url });
    } catch (e: any) {
      addToast({ type: 'error', message: e?.message || 'Failed to upsert resource' });
    }
  };

  const onCreateAssessment = async () => {
    try {
      const out = await api.adminCreateAssessment(assessName.trim(), assessRole.trim() || undefined);
      setAssessId(out.id);
      addToast({ type: 'success', message: `Assessment created (id ${out.id})` });
      await api.logEvent('admin_assessment_create', { id: out.id });
    } catch (e: any) {
      addToast({ type: 'error', message: e?.message || 'Failed to create assessment' });
    }
  };

  const onBulkQuestions = async () => {
    try {
      if (!assessId) { addToast({ type: 'error', message: 'Create/select an assessment first' }); return; }
      const qs = JSON.parse(questionsText);
      const out = await api.adminBulkUpsertQuestions(assessId, qs);
      addToast({ type: 'success', message: `Inserted ${out.count} questions` });
      await api.logEvent('admin_questions_bulk', { assessmentId: assessId, count: out.count });
    } catch (e: any) {
      addToast({ type: 'error', message: e?.message || 'Failed to insert questions' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Admin</h1>
        <div className="flex gap-3">
          <Link href="/dashboard" className="px-3 py-1.5 border rounded-md">Back to Dashboard</Link>
          <Link href="/assessment" className="px-3 py-1.5 border rounded-md">Assessments</Link>
        </div>
      </div>

      <Card title="Skills">
        <div className="flex flex-wrap gap-2 items-end">
          <label className="text-sm">Key
            <input className="block border rounded px-2 py-1" value={skillKey} onChange={e=>setSkillKey(e.target.value)} placeholder="e.g., javascript" />
          </label>
          <label className="text-sm">Name
            <input className="block border rounded px-2 py-1" value={skillName} onChange={e=>setSkillName(e.target.value)} placeholder="e.g., JavaScript" />
          </label>
          <button onClick={onUpsertSkill} className="px-3 py-1.5 bg-primary text-white rounded-md">Save Skill</button>
        </div>
      </Card>

      <Card title="Resources">
        <div className="grid md:grid-cols-2 gap-3">
          <label className="text-sm">Skill Key
            <input className="block border rounded px-2 py-1 w-full" value={res.skillKey} onChange={e=>setRes(v=>({ ...v, skillKey: e.target.value }))} placeholder="javascript" />
          </label>
          <label className="text-sm">URL
            <input className="block border rounded px-2 py-1 w-full" value={res.url} onChange={e=>setRes(v=>({ ...v, url: e.target.value }))} placeholder="https://..." />
          </label>
          <label className="text-sm">Title
            <input className="block border rounded px-2 py-1 w-full" value={res.title} onChange={e=>setRes(v=>({ ...v, title: e.target.value }))} />
          </label>
          <label className="text-sm">Type
            <input className="block border rounded px-2 py-1 w-full" value={res.type} onChange={e=>setRes(v=>({ ...v, type: e.target.value }))} placeholder="article/course/tutorial" />
          </label>
          <label className="text-sm">Provider
            <input className="block border rounded px-2 py-1 w-full" value={res.provider} onChange={e=>setRes(v=>({ ...v, provider: e.target.value }))} />
          </label>
          <label className="text-sm">Level
            <input className="block border rounded px-2 py-1 w-full" value={res.level} onChange={e=>setRes(v=>({ ...v, level: e.target.value }))} placeholder="beginner/intermediate" />
          </label>
          <label className="text-sm">Rating
            <input type="number" className="block border rounded px-2 py-1 w-full" value={res.rating} onChange={e=>setRes(v=>({ ...v, rating: Number(e.target.value) }))} />
          </label>
          <label className="text-sm">Free?
            <input type="checkbox" className="ml-2" checked={res.free} onChange={e=>setRes(v=>({ ...v, free: e.target.checked }))} />
          </label>
          <label className="text-sm">Duration (min)
            <input type="number" className="block border rounded px-2 py-1 w-full" value={res.duration_min} onChange={e=>setRes(v=>({ ...v, duration_min: Number(e.target.value) }))} />
          </label>
        </div>
        <div className="mt-3">
          <button onClick={onUpsertResource} className="px-3 py-1.5 bg-primary text-white rounded-md">Save Resource</button>
        </div>
      </Card>

      <Card title="Assessments">
        <div className="flex flex-wrap gap-2 items-end">
          <label className="text-sm">Name
            <input className="block border rounded px-2 py-1" value={assessName} onChange={e=>setAssessName(e.target.value)} placeholder="e.g., Frontend Basics" />
          </label>
          <label className="text-sm">Role
            <input className="block border rounded px-2 py-1" value={assessRole} onChange={e=>setAssessRole(e.target.value)} placeholder="e.g., frontend_dev" />
          </label>
          <button onClick={onCreateAssessment} className="px-3 py-1.5 bg-primary text-white rounded-md">Create Assessment</button>
          {assessId && <span className="text-sm text-slate-600">Created id: {assessId}</span>}
        </div>
        <div className="mt-4">
          <p className="text-sm font-medium mb-1">Bulk Questions (JSON array)</p>
          <textarea className="w-full border rounded p-2 h-40 font-mono text-sm" value={questionsText} onChange={e=>setQuestionsText(e.target.value)} />
          <div className="mt-2">
            <button onClick={onBulkQuestions} className="px-3 py-1.5 bg-primary text-white rounded-md">Insert Questions</button>
          </div>
        </div>
      </Card>
    </div>
  );
}
