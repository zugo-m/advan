import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const skillsPath = path.join(__dirname, 'skills.json');
let cache = null;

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

function normalizeKey(s){
  return String(s || '')
    .toLowerCase()
    .replace(/[^a-z0-9+.#]+/g, ' ') // allow common symbols in tech terms, replace others with space
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeSkillName(name){
  const raw = String(name || '').trim();
  if (!raw) return '';
  const db = loadSkills();
  const key = normalizeKey(raw);
  if (!key) return '';
  if (db.synonyms[key]) return db.synonyms[key];
  const found = (db.canonical || []).find((c) => normalizeKey(c) === key);
  return found || key; // return canonicalized key if not found
}

export function normalizeBuckets(buckets){
  const toArray = (v) => Array.isArray(v) ? v : (v ? [v] : []);
  const explode = (val) => {
    const s = String(val || '').trim();
    if (!s) return [];
    // split on commas or slashes if the model packed multiple skills into one string
    return s.split(/[,/]+/).map(x => x.trim()).filter(Boolean);
  };
  const norm = (arr) => {
    const out = [];
    for (const item of toArray(arr)){
      const parts = explode(item);
      if (!parts.length){
        const n = normalizeSkillName(String(item));
        if (n) out.push(n);
      } else {
        for (const p of parts){
          const n = normalizeSkillName(p);
          if (n) out.push(n);
        }
      }
    }
    return Array.from(new Set(out));
  };
  const coreKnown = norm(buckets?.coreKnown);
  const coreUnknown = norm(buckets?.coreUnknown);
  const adjacentKnown = norm(buckets?.adjacentKnown);
  const adjacentUnknown = norm(buckets?.adjacentUnknown);
  return { coreKnown, coreUnknown, adjacentKnown, adjacentUnknown };
}
