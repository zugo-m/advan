import Card from '@/components/ui/Card';
import type { LearningWeek } from '@/lib/types';

export default function LearningPlanSimple({ plan }: { plan?: LearningWeek[] }){
  const hasPlan = Array.isArray(plan) && plan.length > 0;
  return (
    <Card title="8-Week Learning Plan (Temporary)">
      {!hasPlan ? (
        <p className="text-slate-600">No plan available. Generate a plan from your dashboard.</p>
      ) : (
        <div className="space-y-4">
          <p className="text-slate-700 text-sm">This is a temporary lightweight view while we finalize the full Learning Plan component.</p>
          <ul className="list-disc list-inside text-slate-700">
            {plan.slice(0, 3).map((w: any, i: number) => (
              <li key={i}>Week {w?.week || i+1}: {(Array.isArray(w?.tasks) ? w.tasks.length : (w?.tasks ? 1 : 0))} tasks</li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}
