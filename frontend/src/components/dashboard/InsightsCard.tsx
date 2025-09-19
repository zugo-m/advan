import Card from '@/components/ui/Card';
import { useEffect, useMemo, useState } from 'react';
import { Line, Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { useApp } from '@/context/AppContext';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Tooltip, Legend, Filler);

export default function InsightsCard(){
  const { progress } = useApp();

  const byWeek = useMemo(() => {
    const map = new Map<number, { total: number; done: number }>();
    for (const p of progress) {
      const e = map.get(p.week) || { total: 0, done: 0 };
      e.total += 1;
      if (p.done) e.done += 1;
      map.set(p.week, e);
    }
    return map;
  }, [progress]);

  const labels = Array.from(byWeek.keys()).sort((a,b)=>a-b);
  const completion = labels.map(w => {
    const e = byWeek.get(w)!; return e.total ? Math.round((e.done/e.total)*100) : 0;
  });

  // Time-on-task derivation placeholder (if time_spent_min is not exposed in progress context yet)
  const [timeByDay, setTimeByDay] = useState<{ label: string; min: number }[]>([]);
  useEffect(() => {
    // In absence of direct per-day time, synthesize from done timestamps later
    // For now, show a flat placeholder to avoid blocking UI
    setTimeByDay([
      { label: 'Mon', min: 30 },
      { label: 'Tue', min: 45 },
      { label: 'Wed', min: 25 },
      { label: 'Thu', min: 50 },
      { label: 'Fri', min: 35 },
      { label: 'Sat', min: 20 },
      { label: 'Sun', min: 10 }
    ]);
  }, []);

  return (
    <Card title="Progress & Insights">
      <div className="grid md:grid-cols-2 gap-6">
        <div>
          <p className="text-sm text-slate-600 mb-2">Weekly completion</p>
          <Line
            data={{
              labels: labels.map(w => `W${w}`),
              datasets: [{
                label: 'Completion %',
                data: completion,
                borderColor: 'rgba(59,130,246,1)',
                backgroundColor: 'rgba(59,130,246,0.15)',
                fill: true,
                tension: 0.3,
              }]
            }}
            options={{ responsive: true, plugins: { legend: { display: false } }, scales: { y: { min: 0, max: 100, ticks: { stepSize: 25 } } } }}
          />
        </div>
        <div>
          <p className="text-sm text-slate-600 mb-2">Time on task (min)</p>
          <Bar
            data={{
              labels: timeByDay.map(d => d.label),
              datasets: [{
                label: 'Minutes',
                data: timeByDay.map(d => d.min),
                backgroundColor: 'rgba(16,185,129,0.6)'
              }]
            }}
            options={{ responsive: true, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }}
          />
        </div>
      </div>
    </Card>
  );
}
