import Card from '@/components/ui/Card';
import { useApp } from '@/context/AppContext';

export default function TodayPanel(){
  const { profile, progress, toggleProgress } = useApp();

  // Pick the next 3 unchecked items, preferring current/earliest week
  const unchecked = progress
    .filter(p => !p.done)
    .sort((a,b) => a.week - b.week || (a.kind === b.kind ? a.item_index - b.item_index : a.kind.localeCompare(b.kind)));
  const count = (profile?.pace === 3 || profile?.pace === 5 || profile?.pace === 7) ? profile.pace : 3;
  const nextThree = unchecked.slice(0, count);

  return (
    <Card title="Today">
      {nextThree.length === 0 ? (
        <p className="text-slate-500">You're all caught up! 🎉</p>
      ) : (
        <ul className="space-y-2">
          {nextThree.map((it, i) => (
            <li key={`${it.week}-${it.kind}-${it.item_index}-${i}`} className="flex items-start gap-2">
              <input
                type="checkbox"
                className="mt-1"
                checked={false}
                onChange={() => profile?.id && toggleProgress(profile.id, { ...it, done: false })}
              />
              <div>
                <p className="text-sm">{it.text}</p>
                <p className="text-xs text-slate-500">Week {it.week} • {it.kind}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
