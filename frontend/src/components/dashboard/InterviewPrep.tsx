import Card from '@/components/ui/Card';
import type { InterviewPrep as TInterviewPrep } from '@/lib/types';

export default function InterviewPrep({ prep }: { prep?: TInterviewPrep }){
  const qs = Array.isArray(prep?.questions)
    ? prep!.questions
    : (typeof (prep as any)?.questions === 'string' && (prep as any)?.questions.trim().length
        ? [String((prep as any).questions)]
        : []);
  const st = Array.isArray(prep?.starTemplates)
    ? prep!.starTemplates
    : (typeof (prep as any)?.starTemplates === 'string' && (prep as any)?.starTemplates.trim().length
        ? [String((prep as any).starTemplates)]
        : []);
  return (
    <Card title="Interview Prep (Optional)">
      {!prep || (qs.length === 0 && st.length === 0) ? (
        <p className="text-slate-500">No interview prep generated yet.</p>
      ) : (
        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <h4 className="font-semibold mb-2">Questions</h4>
            <ul className="list-decimal list-inside space-y-1 text-slate-700">
              {qs.map((q, i) => <li key={i}>{String(q)}</li>)}
            </ul>
          </div>
          <div>
            <h4 className="font-semibold mb-2">STAR Templates</h4>
            <ul className="list-disc list-inside space-y-1 text-slate-700">
              {st.map((s, i) => <li key={i}>{String(s)}</li>)}
            </ul>
          </div>
        </div>
      )}
    </Card>
  );
}
