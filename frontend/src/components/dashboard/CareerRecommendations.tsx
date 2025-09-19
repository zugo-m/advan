import Card from '@/components/ui/Card';
import Expandable from '@/components/ui/Expandable';
import type { CareerRecommendation } from '@/lib/types';
import { anyOverlap } from '@/lib/skillsMatch';
import Chip from '@/components/ui/Chip';
import { useState, useMemo } from 'react';
import { useApp } from '@/context/AppContext';
import SkillsTree from '@/components/ui/SkillsTree';

export default function CareerRecommendations({ careers }: { careers?: CareerRecommendation[] }){
  const { profile, setProfile, generate, addToast } = useApp();
  if (!careers || careers.length === 0) {
    return (
      <Card title="Career Recommendations">
        <p className="text-slate-500">No recommendations yet. Generate a plan to see suggestions.</p>
      </Card>
    );
  }

  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? careers : careers.slice(0, 3);

  const coverageFor = (c: CareerRecommendation) => {
    const s = c.skills || { coreKnown: [], coreUnknown: [], adjacentKnown: [], adjacentUnknown: [] };
    const coreTotal = (s.coreKnown?.length || 0) + (s.coreUnknown?.length || 0);
    const adjTotal = (s.adjacentKnown?.length || 0) + (s.adjacentUnknown?.length || 0);
    const corePct = coreTotal ? Math.round(((s.coreKnown?.length || 0) / coreTotal) * 100) : 0;
    const adjPct = adjTotal ? Math.round(((s.adjacentKnown?.length || 0) / adjTotal) * 100) : 0;
    return { corePct, adjPct };
  };

  // Note: Quick-actions are intentionally not wired here to avoid duplication.
  // Users should act on gaps from the dedicated Skill Gaps section only.

  const onPrioritize = async (name: string) => {
    if (!profile) return;
    const updated = { ...profile, biasCareer: name } as any;
    const id = await setProfile(updated);
    if (id) {
      addToast({ type: 'info', message: `Prioritizing ${name}… regenerating` });
      await generate({ ...updated, id });
    }
  };

  return (
    <div className="space-y-4">
      {(visible ?? []).map((c, idx) => {
        const raw = c.skills || { coreKnown: [], coreUnknown: [], adjacentKnown: [], adjacentUnknown: [] };
        // Promote overlaps with user-provided skills into Known (frontend augmentation only)
        const userSkills = Array.isArray(profile?.skills) ? profile!.skills.map(s => String(s?.name || '').toLowerCase()).filter(Boolean) : [];
        const promote = (arr: string[], knownArr: string[]) => {
          const unk = Array.from(new Set((arr || []).map(String)));
          const known = new Set(knownArr.map(String));
          const remain: string[] = [];
          const moved: string[] = [];
          for (const s of unk){
            const match = anyOverlap(userSkills, s);
            if (match) { if (!known.has(s)) { known.add(s); moved.push(s); } }
            else remain.push(s);
          }
          return { remain, known: Array.from(known) };
        };
        let coreKnown = Array.from(new Set(raw.coreKnown || []));
        let coreUnknown = Array.from(new Set(raw.coreUnknown || []));
        let adjacentKnown = Array.from(new Set(raw.adjacentKnown || []));
        let adjacentUnknown = Array.from(new Set(raw.adjacentUnknown || []));
        if (userSkills.length){
          const p1 = promote(coreUnknown, coreKnown); coreUnknown = p1.remain; coreKnown = p1.known;
          const p2 = promote(adjacentUnknown, adjacentKnown); adjacentUnknown = p2.remain; adjacentKnown = p2.known;
        }
        const skills = { coreKnown, coreUnknown, adjacentKnown, adjacentUnknown };
        return (
        <Card key={idx} title={`${idx + 1}. ${c.name || 'Career'}`}>
          <div className="flex items-center justify-between mb-2">
            <p className="text-slate-700 mr-3 flex-1">{c.rationale}</p>
            {(() => { 
              const coreTotal = (skills.coreKnown?.length || 0) + (skills.coreUnknown?.length || 0);
              const adjTotal = (skills.adjacentKnown?.length || 0) + (skills.adjacentUnknown?.length || 0);
              const cov = {
                corePct: coreTotal ? Math.round(((skills.coreKnown?.length || 0) / coreTotal) * 100) : 0,
                adjPct: adjTotal ? Math.round(((skills.adjacentKnown?.length || 0) / adjTotal) * 100) : 0
              };
              return (
              <div className="w-40 text-xs text-slate-600">
                <div className="mb-1 flex justify-between"><span>Core</span><span>{cov.corePct}%</span></div>
                <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden mb-2"><div className="h-1.5 bg-green-500" style={{ width: `${cov.corePct}%` }} /></div>
                <div className="mb-1 flex justify-between"><span>Adj</span><span>{cov.adjPct}%</span></div>
                <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden"><div className="h-1.5 bg-blue-500" style={{ width: `${cov.adjPct}%` }} /></div>
              </div>
            ); })()}
          </div>
          <div className="mb-3">
            <button onClick={() => onPrioritize(c.name)} className="px-2 py-1 text-xs border rounded-md">Prioritize this career</button>
          </div>
          <SkillsTree skills={skills as any} />
        </Card>
      );})}
      {careers.length > 3 && (
        <div className="text-center">
          <button onClick={() => setShowAll(s=>!s)} className="text-primary underline">
            {showAll ? 'Show Top 3' : `Show All (${careers.length})`}
          </button>
        </div>
      )}
    </div>
  );
}
