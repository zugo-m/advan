import Card from '@/components/ui/Card';

export default function ProfileSummaryCard({ summary }: { summary?: string }){
  return (
    <Card title="Profile Summary">
      {summary ? (
        <p className="text-slate-700 whitespace-pre-wrap">{summary}</p>
      ) : (
        <p className="text-slate-500">No summary yet. Generate recommendations to see insights.</p>
      )}
    </Card>
  );
}
