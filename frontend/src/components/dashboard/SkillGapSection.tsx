import Card from '@/components/ui/Card';
import type { CareerRecommendation } from '@/lib/types';
import { useApp } from '@/context/AppContext';
import { anyOverlap } from '@/lib/skillsMatch';

export default function SkillGapSection({ careers }: { careers?: CareerRecommendation[] }){
  const { profile, generate, setProfile, addToast } = useApp();
  if (!careers || careers.length === 0) {
    return (
      <Card title="Skill Gaps">
        <p className="text-slate-500">No data yet. Generate recommendations to view skill gaps.</p>
      </Card>
    );
  }

  // Helper: promote skills overlapping with user-provided skills into Known (frontend augmentation)
  const userSkills = Array.isArray(profile?.skills) ? profile!.skills.map(s => String(s?.name || '').toLowerCase()).filter(Boolean) : [];
  const promoteBuckets = (c: CareerRecommendation) => {
    const s = c?.skills || { coreKnown: [], coreUnknown: [], adjacentKnown: [], adjacentUnknown: [] };
    const promote = (unknown: string[], known: string[]) => {
      const unk = Array.from(new Set((unknown || []).map(String)));
      const knownSet = new Set((known || []).map(String));
      const remain: string[] = [];
      for (const sk of unk){
        const match = anyOverlap(userSkills, sk);
        if (match) knownSet.add(sk); else remain.push(sk);
      }
      return { remain, known: Array.from(knownSet) };
    };
    let coreKnown = Array.from(new Set(s.coreKnown || []));
    let coreUnknown = Array.from(new Set(s.coreUnknown || []));
    let adjacentKnown = Array.from(new Set(s.adjacentKnown || []));
    let adjacentUnknown = Array.from(new Set(s.adjacentUnknown || []));
    if (userSkills.length){
      const p1 = promote(coreUnknown, coreKnown); coreUnknown = p1.remain; coreKnown = p1.known;
      const p2 = promote(adjacentUnknown, adjacentKnown); adjacentUnknown = p2.remain; adjacentKnown = p2.known;
    }
    return { ...c, skills: { coreKnown, coreUnknown, adjacentKnown, adjacentUnknown } } as CareerRecommendation;
  };

  // De-duplicate careers by name, then augment skills
  const uniqByName: CareerRecommendation[] = Array.from(new Map(
    (careers || []).map((c) => [String(c?.name || '').toLowerCase(), c])
  ).values()).map(promoteBuckets);
  const gapsOnly = uniqByName.filter((c) => {
    const s = c?.skills || { coreUnknown: [], adjacentUnknown: [], coreKnown: [], adjacentKnown: [] };
    return (s.coreUnknown?.length || 0) + (s.adjacentUnknown?.length || 0) > 0;
  });
  // Prefer prioritized career first, then limit to top 3 to avoid overwhelming UI
  const bias = String(profile?.biasCareer || '').toLowerCase();
  const ordered = gapsOnly.sort((a, b) => {
    const an = String(a?.name || '').toLowerCase();
    const bn = String(b?.name || '').toLowerCase();
    if (bias && an === bias) return -1;
    if (bias && bn === bias) return 1;
    return 0;
  });
  const visibleCareers = ordered.slice(0, 3);

  const totals = visibleCareers.reduce((acc, c) => {
    const s = c.skills || { coreKnown: [], coreUnknown: [], adjacentKnown: [], adjacentUnknown: [] };
    acc.coreKnown += (s.coreKnown ?? []).length;
    acc.coreUnknown += (s.coreUnknown ?? []).length;
    acc.adjKnown += (s.adjacentKnown ?? []).length;
    acc.adjUnknown += (s.adjacentUnknown ?? []).length;
    return acc;
  }, { coreKnown: 0, coreUnknown: 0, adjKnown: 0, adjUnknown: 0 });

  const totalCore = totals.coreKnown + totals.coreUnknown || 1;
  const totalAdj = totals.adjKnown + totals.adjUnknown || 1;

  const onAddSkill = async (skill: string) => {
    if (!profile) return;
    addToast({ type: 'info', message: `Focusing on ${skill}… regenerating` });
    await generate({ ...profile, biasSkill: skill });
  };

  const onSaveDefault = async (skill: string) => {
    if (!profile) return;
    const set = new Set([...(profile.biasSkills || []), skill]);
    const updated = { ...profile, biasSkills: Array.from(set) } as any;
    const id = await setProfile(updated);
    if (id) addToast({ type: 'success', message: `Saved ${skill} as a default focus` });
  };

  const overallKnown = totals.coreKnown + totals.adjKnown;
  const overallTotal = totalCore + totalAdj;
  const overallPct = Math.round((overallKnown / (overallTotal || 1)) * 100);

  return (
    <div className="space-y-4">
      <Card title="Summary">
        <div className="flex items-center gap-6">
          <div className="flex-1 space-y-3 text-sm">
            <div>
              <div className="flex justify-between">
                <span>Core Skills Coverage</span>
                <span>{totals.coreKnown}/{totalCore} known</span>
              </div>
              <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                <div className="h-2 bg-green-500" style={{ width: `${Math.round((totals.coreKnown/totalCore)*100)}%` }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between">
                <span>Adjacent Skills Coverage</span>
                <span>{totals.adjKnown}/{totalAdj} known</span>
              </div>
              <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                <div className="h-2 bg-blue-500" style={{ width: `${Math.round((totals.adjKnown/totalAdj)*100)}%` }} />
              </div>
            </div>
          </div>
          <Donut pct={overallPct} label={`${overallKnown}/${overallTotal}`} />
        </div>
      </Card>
      {visibleCareers.map((c, idx) => {
        const skills = c.skills || { coreKnown: [], coreUnknown: [], adjacentKnown: [], adjacentUnknown: [] };
        const coreUnk = Array.from(new Set((skills.coreUnknown ?? []).map(String)));
        const adjUnk = Array.from(new Set((skills.adjacentUnknown ?? []).map(String)));
        return (
        <Card key={idx} title={`Skill Gap – ${c.name || 'Career'}`}>
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-semibold mb-1">Core Skills (Unknown)</h4>
              <ul className="space-y-2 text-amber-700">
                {coreUnk.length ? coreUnk.map((s, i) => (
                  <li key={i} className="flex items-center justify-between gap-3">
                    <span className="list-disc list-inside">{s}</span>
                    <span className="shrink-0 flex items-center gap-2">
                      <button className="px-2 py-0.5 text-xs border rounded-md" onClick={() => onAddSkill(s)}>Add to Week 1</button>
                      <button className="px-2 py-0.5 text-xs border rounded-md" onClick={() => onAddSkill(s)}>Add to Week 2</button>
                      <button className="px-2 py-0.5 text-xs border rounded-md" onClick={() => onSaveDefault(s)}>Save default</button>
                    </span>
                  </li>
                )) : <li>None</li>}
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-1">Adjacent Skills (Unknown)</h4>
              <ul className="space-y-2 text-amber-700">
                {adjUnk.length ? adjUnk.map((s, i) => (
                  <li key={i} className="flex items-center justify-between gap-3">
                    <span className="list-disc list-inside">{s}</span>
                    <span className="shrink-0 flex items-center gap-2">
                      <button className="px-2 py-0.5 text-xs border rounded-md" onClick={() => onAddSkill(s)}>Add to Week 1</button>
                      <button className="px-2 py-0.5 text-xs border rounded-md" onClick={() => onAddSkill(s)}>Add to Week 2</button>
                      <button className="px-2 py-0.5 text-xs border rounded-md" onClick={() => onSaveDefault(s)}>Save default</button>
                    </span>
                  </li>
                )) : <li>None</li>}
              </ul>
            </div>
          </div>
        </Card>
      );})}
    </div>
  );
}

// Simple SVG donut chart (no dependencies)
function Donut({ pct, label }: { pct: number; label: string }){
  const r = 26; // radius
  const c = 2 * Math.PI * r; // circumference
  const clamped = Math.max(0, Math.min(100, pct || 0));
  const dash = (clamped / 100) * c;
  const size = 64;
  const center = size / 2;
  return (
    <div className="relative" title={`Overall coverage: ${clamped}%`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={center} cy={center} r={r} fill="none" stroke="#e5e7eb" strokeWidth={8} />
        <circle
          cx={center}
          cy={center}
          r={r}
          fill="none"
          stroke="#10b981"
          strokeWidth={8}
          strokeDasharray={`${dash} ${c - dash}`}
          transform={`rotate(-90 ${center} ${center})`}
          strokeLinecap="round"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center text-xs font-medium">
        {label}
      </div>
    </div>
  );
}
