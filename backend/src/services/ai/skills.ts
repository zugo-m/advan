import fs from 'fs';
import path from 'path';

const skillsPath = path.resolve(process.cwd(), 'backend/src/services/ai/skills.json');
let cache: any = null;

function loadSkills(){
  if (!cache){
    try {
      const raw = fs.readFileSync(skillsPath, 'utf-8');
      cache = JSON.parse(raw);
    } catch {
      cache = { canonical: [], synonyms: {}, buckets: { core: [], adjacent: [] } };
    }
  }
  return cache;
}

export function normalizeSkillName(name: string): string {
  const s = String(name || '').trim();
  if (!s) return '';
  const db = loadSkills();
  const key = s.toLowerCase();
  if (db.synonyms[key]) return db.synonyms[key];
  // try basic canonical capitalization match
  const found = db.canonical.find((c: string) => c.toLowerCase() === key);
  return found || s;
}

export function normalizeBuckets(buckets: any){
  const db = loadSkills();
  const norm = (arr: any) => Array.from(new Set((Array.isArray(arr)? arr: (arr? [arr]: [])).map((x: any) => normalizeSkillName(String(x))).filter(Boolean)));
  const coreKnown = norm(buckets?.coreKnown);
  const coreUnknown = norm(buckets?.coreUnknown);
  const adjacentKnown = norm(buckets?.adjacentKnown);
  const adjacentUnknown = norm(buckets?.adjacentUnknown);
  return { coreKnown, coreUnknown, adjacentKnown, adjacentUnknown };
}
