import Card from '@/components/ui/Card';
import type { LearningWeek, ProgressItem } from '@/lib/types';
import { useApp } from '@/context/AppContext';
import { useEffect, useMemo, useRef, useState } from 'react';
import ProgressBar from '@/components/ui/ProgressBar';
import { exportPlanToJson, exportPlanToMarkdown, exportWeekToMarkdown } from '@/lib/export';
import { api } from '@/lib/api';
import { buildGoogleCalendarUrl, buildOutlookCalendarUrl, buildICS } from '@/lib/calendar';

export default function LearningPlan({ plan }: { plan?: LearningWeek[] }){
  const { profile, progress, toggleProgress, addToast, generate, loading } = useApp();
  const totalWeeks = Array.isArray(plan) ? plan.length : 0;
  const initialWeeks = totalWeeks > 0 ? totalWeeks : 8;
  const [expandedWeeks, setExpandedWeeks] = useState<Set<number>>(() => new Set(Array.from({ length: initialWeeks }, (_, i) => i + 1)));
  const [editWeeks, setEditWeeks] = useState<number>(totalWeeks || 8);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const hasPlan = Array.isArray(plan) && plan.length > 0;

  // Derive per-week progress
  const progressByWeek = useMemo(() => {
    const map = new Map<number, { total: number; done: number }>();
    for (const p of progress) {
      const entry = map.get(p.week) || { total: 0, done: 0 };
      entry.total += 1;
      if (p.done) entry.done += 1;
      map.set(p.week, entry);
    }
    return map;
  }, [progress]);

  const exportAll = () => {
    try {
      exportPlanToMarkdown({ learningPlan: plan || [] } as any);
      addToast({ type: 'success', message: 'Exported plan to Markdown' });
    } catch (e: any) {
      addToast({ type: 'error', message: e?.message || 'Export failed' });
    }
  };

  // Keep expanded state in sync when plan length changes
  useEffect(() => {
    const weeks = Array.isArray(plan) ? plan.length : 0;
    if (weeks > 0) setExpandedWeeks(new Set(Array.from({ length: weeks }, (_, i) => i + 1)));
  }, [totalWeeks]);

  if (!hasPlan) {
    return (
      <Card title="Learning Plan">
        <p className="text-slate-600">No plan available. Generate a plan from your dashboard.</p>
      </Card>
    );
  }

  return (
    <Card title={`${totalWeeks}-Week Learning Plan`}>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button className="px-3 py-1.5 text-sm border rounded" onClick={exportAll}>Export Markdown</button>
        <button className="px-3 py-1.5 text-sm border rounded" onClick={() => exportPlanToJson({ learningPlan: plan || [] } as any)}>Export JSON</button>
        <span className="mx-2 text-slate-400">|</span>
        <button className="px-3 py-1.5 text-sm border rounded" onClick={()=>setExpandedWeeks(new Set(Array.from({ length: totalWeeks }, (_, i) => i + 1)))}>Expand all</button>
        <button className="px-3 py-1.5 text-sm border rounded" onClick={()=>setExpandedWeeks(new Set())}>Collapse all</button>
        <span className="mx-2 text-slate-400">|</span>
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-600">Plan length</label>
          <input
            type="number"
            min={1}
            max={52}
            value={editWeeks}
            onChange={e=>setEditWeeks(Math.max(1, Math.min(52, parseInt(e.target.value || '0') || 0)))}
            className="w-20 px-2 py-1 border rounded text-sm"
          />
          <button
            className="px-3 py-1.5 text-sm bg-primary text-white rounded disabled:opacity-60"
            disabled={loading || !profile?.id}
            onClick={async ()=>{
              if (!profile) { addToast({ type: 'error', message: 'Create/save your profile first' }); return; }
              try {
                await generate({ ...profile, durationWeeks: editWeeks });
                addToast({ type: 'success', message: `Regenerated plan for ${editWeeks} weeks` });
              } catch (e: any) {
                addToast({ type: 'error', message: e?.message || 'Failed to regenerate plan' });
              }
            }}
          >{loading ? 'Regenerating…' : 'Regenerate'}</button>
        </div>
      </div>

      <div className="grid md:grid-cols-[1fr_220px] gap-6" ref={containerRef}>
        <div className="space-y-6">
          {(plan || []).map((week, idx) => {
            const w = Number(week?.week) || (idx + 1);
            const milestones: string[] = Array.isArray(week?.milestones)
              ? week.milestones
              : (typeof week?.milestones === 'string' && week?.milestones ? [String(week?.milestones)] : []);
            const tasks: string[] = Array.isArray(week?.tasks)
              ? week.tasks
              : (typeof week?.tasks === 'string' && week?.tasks ? [String(week?.tasks)] : []);
            const counts = progressByWeek.get(w) || { total: milestones.length + tasks.length, done: 0 };
            const pct = counts.total ? Math.round((counts.done / counts.total) * 100) : 0;
            const isOpen = expandedWeeks.has(w);

            // Heuristically derive a target skill tag from the first milestone/task
            const tagSkill = deriveSkill(milestones[0] || tasks[0] || '') || '';
            return (
              <section key={w} id={`week-${w}`} className="border rounded-md p-4">
                <div className="flex items-center justify-between mb-2 gap-3">
                  <div className="flex items-center gap-3">
                    <button
                      aria-expanded={isOpen}
                      aria-controls={`week-body-${w}`}
                      onClick={()=>{
                        setExpandedWeeks(prev => {
                          const next = new Set(prev);
                          if (next.has(w)) next.delete(w); else next.add(w);
                          return next;
                        });
                      }}
                      className="text-sm border rounded px-2 py-0.5"
                      title={isOpen ? 'Collapse' : 'Expand'}
                    >{isOpen ? '−' : '+'}</button>
                    <h3 className="text-lg font-semibold">Week {w}</h3>
                    {tagSkill && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 border text-slate-700" title="Target skill for this week">{tagSkill}</span>
                    )}
                    <span className="text-sm text-slate-600">{counts.done}/{counts.total} done</span>
                  </div>
                  <div className="w-40">
                    <ProgressBar value={pct} />
                  </div>
                </div>

                <div id={`week-body-${w}`} hidden={!isOpen}>
                  {/* Milestones */}
                  <div className="mb-3">
                    <p className="font-medium mb-1">Milestones</p>
                    {milestones.length === 0 ? (
                      <p className="text-slate-600 text-sm">No milestones</p>
                    ) : (
                      <ul className="space-y-1">
                        {milestones.map((m, i) => {
                          const item: ProgressItem = { week: w, kind: 'milestone' as any, item_index: i, text: String(m), done: !!progress.find(p => p.week===w && p.kind==='milestone' && p.item_index===i)?.done };
                          const current = progress.find(p => p.week===w && p.kind==='milestone' && p.item_index===i)?.done || false;
                          return (
                            <li key={i} className="flex items-start gap-2">
                              <label className="flex items-start gap-2">
                                <input type="checkbox" checked={current} onChange={()=> profile?.id && toggleProgress(profile.id, item)} />
                                <span className="text-slate-800">{renderTextWithLinks(m)}</span>
                              </label>
                              <span className="ml-auto text-xs text-slate-500" title={getHint(m)}>ℹ︎</span>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>

                  {/* Tasks */}
                  <div className="mb-3">
                    <p className="font-medium mb-1">Tasks</p>
                    {tasks.length === 0 ? (
                      <p className="text-slate-600 text-sm">No tasks</p>
                    ) : (
                      <ul className="space-y-1">
                        {tasks.map((t, i) => {
                          const item: ProgressItem = { week: w, kind: 'task' as any, item_index: i, text: String(t), done: !!progress.find(p => p.week===w && p.kind==='task' && p.item_index===i)?.done };
                          const current = progress.find(p => p.week===w && p.kind==='task' && p.item_index===i)?.done || false;
                          return (
                            <li key={i} className="flex items-start gap-2">
                              <label className="flex items-start gap-2 flex-1">
                                <input type="checkbox" checked={current} onChange={()=> profile?.id && toggleProgress(profile.id, item)} />
                                <span className="text-slate-800 break-words flex-1">{renderTextWithLinks(t)}</span>
                              </label>
                              <div className="flex items-center gap-2">
                                <CalendarButtons week={w} text={t} />
                                <ResourceHint text={t} />
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>

                  {/* Weekly check-in */}
                  <WeeklyCheckIn userId={profile?.id} week={w} />
                </div>
              </section>
            );
          })}
        </div>

        {/* Sticky week navigator */}
        <aside className="hidden md:block sticky top-4 h-fit border rounded-md p-3 bg-slate-50">
          <p className="text-sm font-medium mb-2">Weeks</p>
          <ul className="space-y-1">
            {(plan || []).map((week, idx) => {
              const w = Number(week?.week) || (idx + 1);
              const milestones: string[] = Array.isArray(week?.milestones) ? week.milestones : (typeof week?.milestones === 'string' && week?.milestones ? [String(week?.milestones)] : []);
              const tasks: string[] = Array.isArray(week?.tasks) ? week.tasks : (typeof week?.tasks === 'string' && week?.tasks ? [String(week?.tasks)] : []);
              const counts = progressByWeek.get(w) || { total: milestones.length + tasks.length, done: 0 };
              const isOpen = expandedWeeks.has(w);
              return (
                <li key={w} className="flex items-center justify-between">
                  <button className="text-sm underline" onClick={()=>{
                    document.getElementById(`week-${w}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}>Week {w}</button>
                  <button className="text-xs border rounded px-1 py-0.5" onClick={()=>{
                    setExpandedWeeks(prev => { const next = new Set(prev); if (isOpen) next.delete(w); else next.add(w); return next; });
                  }}>{counts.done}/{counts.total} {isOpen ? '▾' : '▸'}</button>
                </li>
              );
            })}
          </ul>
        </aside>
      </div>
    </Card>
  );
}

// Derive a lightweight tooltip from parentheses or dash-separated notes
function getHint(text: string): string {
  const paren = /\(([^)]+)\)/.exec(text);
  if (paren?.[1]) return paren[1];
  const dash = text.split(' — ');
  if (dash.length > 1) return dash.slice(1).join(' — ');
  return text.length > 120 ? text.slice(0, 120) + '…' : text;
}

// Render anchors for URLs inside text
function renderTextWithLinks(text: string){
  const urlRegex = /(https?:\/\/[^\s)]+)/g;
  const parts = text.split(urlRegex);
  return (
    <>
      {parts.map((part, i) => {
        if ((/^https?:\/\//).test(part)) {
          return <a key={i} href={part} target="_blank" rel="noreferrer" className="text-primary underline break-all">{part}</a>;
        }
        return <span key={i}>{part}</span>;
      })}
    </>
  );
}

// Simple highlighter for plain string content; complex JSX returns as-is
function highlight(content: any, query: string){
  if (!query) return content;
  if (typeof content !== 'string') return content;
  const parts = content.split(new RegExp(`(${query.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')})`, 'ig'));
  return (
    <>
      {parts.map((p, i) => (
        p.toLowerCase() === query.toLowerCase()
          ? <mark key={i} className="bg-yellow-200 px-0.5">{p}</mark>
          : <span key={i}>{p}</span>
      ))}
    </>
  );
}

// Derive skill key from free text
function deriveSkill(text: string): string | undefined {
  const t = text.toLowerCase();
  const candidates = [
    'javascript','typescript','react','node','express','sql','sqlite','git','linux','html','css','tailwind','next.js','nextjs','algorithms','data structures'
  ];
  for (const c of candidates) {
    if (t.includes(c)) return c.replace('nextjs','next.js');
  }
  const m = text.match(/([A-Za-z][A-Za-z0-9+.#-]{2,})/);
  return m?.[1]?.toLowerCase();
}

// Lightweight resource suggestions for a plan item
function ResourceHint({ text }: { text: string }){
  const { profile, addToast } = useApp();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<Array<{ id: number; url: string; title?: string; provider?: string; level?: string; rating?: number; avg_rating?: number; ratings_count?: number; free?: boolean; duration_min?: number }>>([]);
  const [prereqs, setPrereqs] = useState<Array<{ key: string; name: string }>>([]);

  const skill = deriveSkill(text);

  const load = async () => {
    if (!skill) return;
    setLoading(true);
    try {
      const res = await api.resources(skill);
      setItems(res.slice(0, 3));
      try {
        const pres = await api.skillPrereqs(skill);
        setPrereqs(Array.isArray(pres) ? pres : []);
      } catch {}
    } finally {
      setLoading(false);
    }
  };

  if (!skill) return null;

  return (
    <div className="ml-auto pl-2">
      {!open ? (
        <button className="text-xs underline text-primary" onClick={() => { setOpen(true); load(); }}>Resources</button>
      ) : (
        <div className="mt-1 text-xs text-slate-600 border rounded p-2 w-full">
          <div className="flex items-center justify-between mb-1">
            <span>Resources for “{skill}”</span>
            <button className="text-slate-500 hover:text-slate-700" onClick={() => setOpen(false)}>✕</button>
          </div>
          {loading ? (
            <p>Loading…</p>
          ) : items.length ? (
            <ul className="space-y-1">
              {items.map((r) => (
                <li key={r.id} className="flex items-center gap-2">
                  <div className="flex-1">
                    <a href={r.url} target="_blank" rel="noreferrer" className="text-primary underline">
                      {r.title || r.url}
                    </a>
                    <span className="ml-1 text-slate-500">{r.provider ? `• ${r.provider}` : ''} {r.free ? '• Free' : ''} {r.duration_min ? `• ${r.duration_min}m` : ''}</span>
                    <div className="text-[11px] text-slate-500">
                      {typeof r.avg_rating === 'number' ? `Avg ${r.avg_rating}★` : 'No ratings yet'} {r.ratings_count ? `(${r.ratings_count})` : ''}
                    </div>
                  </div>
                  <button
                    className="text-xs border rounded px-2 py-0.5"
                    onClick={async ()=>{
                      try {
                        if (!profile?.id) { addToast({ type: 'error', message: 'Sign in / create profile to save' }); return; }
                        await api.userResourcesAdd(profile.id, { url: r.url, title: r.title, skillKey: skill });
                        addToast({ type: 'success', message: 'Saved to My Resources' });
                      } catch (e: any) {
                        addToast({ type: 'error', message: e?.message || 'Failed to save' });
                      }
                    }}
                  >Save</button>
                  <RatingStars
                    value={0}
                    onRate={async (val)=>{
                      try {
                        if (!profile?.id) { addToast({ type: 'error', message: 'Sign in to rate' }); return; }
                        const out = await api.rateResource(r.id, profile.id, val);
                        addToast({ type: 'success', message: 'Thanks for rating!' });
                        setItems(prev => prev.map(it => it.id === r.id ? { ...it, avg_rating: out?.avg ?? it.avg_rating, ratings_count: out?.count ?? it.ratings_count } : it));
                      } catch (e: any) {
                        addToast({ type: 'error', message: e?.message || 'Failed to rate' });
                      }
                    }}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <p>No curated resources yet.</p>
          )}
          {prereqs.length > 0 && (
            <div className="mt-2 text-[11px] text-slate-600">
              <span className="font-medium">Prerequisites:</span> {prereqs.map(p => p.name).join(', ')}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// Weekly Check-in Panel (standalone)
function WeeklyCheckIn({ userId, week }: { userId?: number; week: number }){
  const { addToast } = useApp();
  const [rating, setRating] = useState<'easy' | 'ok' | 'hard' | undefined>(undefined);
  const [blockers, setBlockers] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!userId || !rating) { addToast({ type: 'error', message: 'Select a rating (and ensure you are signed in).' }); return; }
    setBusy(true);
    try {
      await api.submitCheckin(userId, week, rating, blockers || undefined);
      addToast({ type: 'success', message: 'Check-in submitted' });
    } catch (e: any) {
      addToast({ type: 'error', message: e?.message || 'Failed to submit check-in' });
    } finally {
      setBusy(false);
    }
  };

  const adapt = async () => {
    if (!userId) return;
    setBusy(true);
    try {
      const out = await api.adaptPlanAuto(userId);
      if (out?.ok) addToast({ type: 'success', message: 'Plan auto-adapted from your feedback' });
    } catch (e: any) {
      addToast({ type: 'error', message: e?.message || 'Failed to auto-adapt' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="border rounded-md p-3 bg-slate-50">
      <div className="flex items-center justify-between mb-2">
        <p className="text-sm font-medium">Weekly Check‑in</p>
        <div className="flex items-center gap-2">
          <button className={`px-2 py-1 text-xs border rounded ${rating==='easy' ? 'bg-emerald-100 border-emerald-300' : ''}`} onClick={()=>setRating('easy')}>Too easy</button>
          <button className={`px-2 py-1 text-xs border rounded ${rating==='ok' ? 'bg-blue-100 border-blue-300' : ''}`} onClick={()=>setRating('ok')}>OK</button>
          <button className={`px-2 py-1 text-xs border rounded ${rating==='hard' ? 'bg-amber-100 border-amber-300' : ''}`} onClick={()=>setRating('hard')}>Too hard</button>
        </div>
      </div>
      <div className="flex flex-col md:flex-row gap-2">
        <input className="flex-1 border rounded px-2 py-1 text-sm" placeholder="Any blockers? (optional)" value={blockers} onChange={e=>setBlockers(e.target.value)} />
        <div className="flex items-center gap-2">
          <button disabled={busy} className="px-3 py-1.5 text-sm border rounded-md disabled:opacity-60" onClick={submit}>Submit</button>
          <button disabled={busy || !rating} className="px-3 py-1.5 text-sm bg-primary text-white rounded-md disabled:opacity-60" onClick={adapt}>Auto‑adapt next weeks</button>
        </div>
      </div>
    </div>
  );
}

// Simple star rating control (1..5)
function RatingStars({ value = 0, onRate }: { value?: number; onRate: (val: number) => void }){
  const [hover, setHover] = useState<number | null>(null);
  const current = hover ?? value;
  return (
    <div className="flex items-center" onMouseLeave={()=>setHover(null)}>
      {[1,2,3,4,5].map(n => (
        <button
          key={n}
          aria-label={`Rate ${n}`}
          className="text-xs"
          onMouseEnter={()=>setHover(n)}
          onClick={()=>onRate(n)}
          title={`Rate ${n}`}
        >
          <span className={n <= current ? 'text-amber-500' : 'text-slate-400'}>★</span>
        </button>
      ))}
    </div>
  );
}

// Calendar quick-add buttons for a task
function CalendarButtons({ week, text }: { week: number; text: string }){
  const [open, setOpen] = useState(false);
  const title = text.length > 80 ? text.slice(0, 77) + '…' : text;
  const now = new Date();
  const start = new Date(now.getTime() + 5 * 60 * 1000);
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  const description = `Week ${week} task`;
  const gcal = buildGoogleCalendarUrl({ title, description, start, end });
  const outlook = buildOutlookCalendarUrl({ title, description, start, end });
  const ics = buildICS({ title, description, start, end });

  const downloadIcs = () => {
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sca-week${week}.ics`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="relative">
      <button className="text-xs border rounded px-2 py-0.5" onClick={()=>setOpen(o=>!o)}>Add to calendar</button>
      {open && (
        <div className="absolute right-0 mt-1 bg-white border rounded shadow text-xs z-10">
          <button className="block w-full text-left px-3 py-1 hover:bg-slate-50" onClick={()=>{ window.open(gcal, '_blank', 'noopener'); setOpen(false); }}>Google Calendar</button>
          <button className="block w-full text-left px-3 py-1 hover:bg-slate-50" onClick={()=>{ window.open(outlook, '_blank', 'noopener'); setOpen(false); }}>Outlook</button>
          <button className="block w-full text-left px-3 py-1 hover:bg-slate-50" onClick={()=>{ downloadIcs(); setOpen(false); }}>Download .ics</button>
        </div>
      )}
    </div>
  );
}
