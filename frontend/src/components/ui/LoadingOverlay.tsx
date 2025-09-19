import { useApp } from '@/context/AppContext';
import { useEffect, useMemo, useRef, useState } from 'react';

export default function LoadingOverlay(){
  const { profile, model, loadingStage, loadingPct, loadingMessage } = useApp();
  const [idx, setIdx] = useState(0);
  const stepTimerRef = useRef<any>(null);
  const [displayPct, setDisplayPct] = useState<number>(loadingPct ?? 5);

  // Build contextual steps
  const steps = useMemo(() => {
    const common = [
      'Validating inputs',
      `Contacting ${model} model`,
      'Generating career matches',
      'Building your 8-week learning plan',
      'Preparing interview questions and STAR templates'
    ];
    if (profile?.resumeText) {
      return [
        'Collecting your details',
        'Parsing your resume',
        'Extracting education, skills and experience',
        ...common
      ];
    }
    return [
      'Collecting your details',
      'Analyzing your interests and strengths',
      'Inferring target roles and skill gaps',
      ...common
    ];
  }, [profile?.resumeText, model]);

  useEffect(() => {
    // Only run local step progression if we don't have live streaming stages
    if (loadingStage) {
      if (stepTimerRef.current) { clearInterval(stepTimerRef.current); stepTimerRef.current = null; }
      return;
    }
    setIdx(0);
    const t = setInterval(() => {
      setIdx((i) => {
        if (i >= steps.length - 1) {
          clearInterval(t);
          return i;
        }
        return i + 1;
      });
    }, 1400);
    stepTimerRef.current = t;
    return () => { if (t) clearInterval(t); stepTimerRef.current = null; };
  }, [steps.length, loadingStage]);

  // Tween display percentage towards target to avoid jumpy bar
  useEffect(() => {
    const target = typeof loadingPct === 'number' ? loadingPct : Math.round(((idx + 1) / steps.length) * 100);
    const start = displayPct;
    if (!Number.isFinite(target)) return;
    if (Math.abs(target - start) < 1) { setDisplayPct(target); return; }
    const duration = 260; // ms
    const startTs = performance.now();
    let raf: number;
    const tick = (ts: number) => {
      const t = Math.min(1, (ts - startTs) / duration);
      const eased = start + (target - start) * t;
      setDisplayPct(eased);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [loadingPct, idx, steps.length]);

  const pct = Math.max(0, Math.min(100, Math.round(displayPct)));
  const headline = loadingMessage || (loadingStage ? `${loadingStage}` : 'Working on your personalized plan...');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/70 backdrop-blur-sm">
      <div className="w-[90%] max-w-xl rounded-lg bg-white shadow p-6">
        <div className="flex items-center gap-3 mb-3">
          {/* Robust spinner: SVG arc with motion-safe animation and inline fallback */}
          <svg
            className="h-6 w-6 text-primary motion-safe:animate-spin ska-spin"
            viewBox="0 0 24 24"
            role="status"
            aria-label="Loading"
            style={{ animation: 'ska-spin 1s linear infinite' }}
          >
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
            <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 0 1 8-8v4a4 4 0 0 0-4 4H4z" />
          </svg>
          <p className="text-slate-800 font-medium">{headline}</p>
        </div>
        <div className="h-2 bg-slate-200 rounded-full overflow-hidden mb-3">
          <div className="h-2 bg-primary transition-all duration-300" style={{ width: `${pct}%` }} />
        </div>
        {!loadingStage && (
          <ul className="space-y-1 text-sm">
            {steps.map((s, i) => (
              <li key={i} className={`flex items-center gap-2 ${i <= idx ? 'text-slate-800' : 'text-slate-400'}`}>
                <span className={`inline-block w-2 h-2 rounded-full ${i < idx ? 'bg-primary' : i === idx ? 'bg-primary/60 animate-pulse' : 'bg-slate-300'}`} />
                <span>{s}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-xs text-slate-500">Tip: You can switch models in the header. Current: {model}</p>
      </div>
    </div>
  );
}
