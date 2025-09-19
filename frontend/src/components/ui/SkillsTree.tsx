import React, { useState } from 'react';
import Chip from '@/components/ui/Chip';

export type SkillsBuckets = {
  coreKnown: string[];
  coreUnknown: string[];
  adjacentKnown: string[];
  adjacentUnknown: string[];
};

function Section({ title, children }: { title: string; children: React.ReactNode }){
  const [open, setOpen] = useState(true);
  return (
    <div className="border rounded-md">
      <button type="button" onClick={() => setOpen(!open)} className="w-full flex items-center justify-between px-3 py-2 text-left">
        <span className="font-medium">{title}</span>
        <span className={`transition-transform ${open ? 'rotate-90' : ''}`}>›</span>
      </button>
      {open && <div className="px-3 pb-3">{children}</div>}
    </div>
  );
}

type SkillsTreeProps = {
  skills: SkillsBuckets;
  onAdd?: (skill: string, week: 1 | 2) => void;
  onSaveDefault?: (skill: string) => void;
};

export default function SkillsTree({ skills, onAdd, onSaveDefault }: SkillsTreeProps){
  const s = skills || { coreKnown: [], coreUnknown: [], adjacentKnown: [], adjacentUnknown: [] };
  return (
    <div className="space-y-2 text-sm">
      <Section title="Core">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <p className="font-medium">Known</p>
            <div className="flex flex-wrap gap-1">
              {(s.coreKnown ?? []).map((x, i) => <Chip key={`ck-${i}`} color="green" variant="outline">{x}</Chip>)}
            </div>
          </div>
          <div>
            <p className="font-medium">Unknown</p>
            <div className="space-y-1">
              {(s.coreUnknown ?? []).map((x, i) => (
                <div key={`cu-${i}`} className="flex flex-wrap items-center gap-2">
                  <Chip color="amber" variant="outline">{x}</Chip>
                  {onAdd && (
                    <>
                      <button className="text-xs border rounded px-2 py-0.5" onClick={() => onAdd(x, 1)}>Add to Week 1</button>
                      <button className="text-xs border rounded px-2 py-0.5" onClick={() => onAdd(x, 2)}>Add to Week 2</button>
                    </>
                  )}
                  {onSaveDefault && (
                    <button className="text-xs border rounded px-2 py-0.5" onClick={() => onSaveDefault(x)}>Save default</button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </Section>
      <Section title="Adjacent">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <p className="font-medium">Known</p>
            <div className="flex flex-wrap gap-1">
              {(s.adjacentKnown ?? []).map((x, i) => <Chip key={`ak-${i}`} color="green" variant="soft">{x}</Chip>)}
            </div>
          </div>
          <div>
            <p className="font-medium">Unknown</p>
            <div className="space-y-1">
              {(s.adjacentUnknown ?? []).map((x, i) => (
                <div key={`au-${i}`} className="flex flex-wrap items-center gap-2">
                  <Chip color="amber" variant="soft">{x}</Chip>
                  {onAdd && (
                    <>
                      <button className="text-xs border rounded px-2 py-0.5" onClick={() => onAdd(x, 1)}>Add to Week 1</button>
                      <button className="text-xs border rounded px-2 py-0.5" onClick={() => onAdd(x, 2)}>Add to Week 2</button>
                    </>
                  )}
                  {onSaveDefault && (
                    <button className="text-xs border rounded px-2 py-0.5" onClick={() => onSaveDefault(x)}>Save default</button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </Section>
    </div>
  );
}
