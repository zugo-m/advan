import Card from '@/components/ui/Card';
import ProgressBar from '@/components/ui/ProgressBar';
import { useApp } from '@/context/AppContext';

export default function ProgressSummary(){
  const { progress } = useApp();
  const total = progress.length || 0;
  const done = progress.filter(p => p.done).length;
  const pct = total ? Math.round((done / total) * 100) : 0;

  return (
    <Card title="Your Progress">
      <div className="flex items-center justify-between mb-2">
        <p className="text-slate-700">Overall completion</p>
        <p className="font-semibold">{pct}%</p>
      </div>
      <ProgressBar value={pct} />
      <p className="mt-2 text-xs text-slate-500">{done} of {total} items completed</p>
    </Card>
  );
}
