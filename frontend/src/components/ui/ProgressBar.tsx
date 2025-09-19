export default function ProgressBar({ value }: { value: number }){
  return (
    <div className="w-full bg-slate-200 rounded-full h-2">
      <div className="bg-accent h-2 rounded-full" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}
