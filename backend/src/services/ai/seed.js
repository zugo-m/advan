import fs from 'fs';
import path from 'path';
import db from '../../services/db/index.js';

const SKILLS_PATH = path.resolve(process.cwd(), 'backend/src/services/ai/skills.json');
const RESOURCES_PATH = path.resolve(process.cwd(), 'backend/src/services/ai/resources.json');

function safeJsonRead(p) {
  try {
    if (!fs.existsSync(p)) return null;
    const txt = fs.readFileSync(p, 'utf-8');
    return JSON.parse(txt);
  } catch {
    return null;
  }
}

function normalizeKey(name) {
  return String(name || '').trim().toLowerCase();
}

function upsertSkill(key, name) {
  if (!key || !name) return;
  const row = db.prepare('SELECT id FROM skills WHERE key = ?').get(key);
  if (!row) {
    db.prepare('INSERT INTO skills (key, name) VALUES (?, ?)').run(key, name);
  } else {
    db.prepare('UPDATE skills SET name = ? WHERE id = ?').run(name, row.id);
  }
}

function getSkillIdByKey(key) {
  const row = db.prepare('SELECT id FROM skills WHERE key = ?').get(key);
  return row?.id;
}

function upsertResource(skillId, url, title) {
  if (!skillId || !url) return;
  const exists = db.prepare('SELECT id FROM resources WHERE skill_id = ? AND url = ?').get(skillId, url);
  if (!exists) {
    db.prepare('INSERT INTO resources (skill_id, url, title, free) VALUES (?, ?, ?, 1)').run(skillId, url, title || null);
  }
}

export function seedSkillsAndResources() {
  const skillsJson = safeJsonRead(SKILLS_PATH);
  if (skillsJson && Array.isArray(skillsJson.canonical)) {
    for (const name of skillsJson.canonical) {
      const key = normalizeKey(name);
      upsertSkill(key, String(name));
    }
  }
  // Seed resources mapping
  const resourcesJson = safeJsonRead(RESOURCES_PATH) || {};
  for (const [name, urls] of Object.entries(resourcesJson)) {
    const key = normalizeKey(name);
    const skillId = getSkillIdByKey(key);
    if (!skillId) {
      // ensure skill exists for this resource key
      upsertSkill(key, String(name));
    }
    const finalSkillId = getSkillIdByKey(key);
    if (finalSkillId) {
      const arr = Array.isArray(urls) ? urls : [];
      for (const u of arr) {
        if (typeof u === 'string' && u.trim()) upsertResource(finalSkillId, u.trim(), null);
      }
    }
  }
}

function debounce(fn, delay = 500) {
  let t = null;
  return (...args) => {
    if (t) clearTimeout(t);
    t = setTimeout(() => fn(...args), delay);
  };
}

export function watchAndAutoSeed() {
  const reseed = debounce(() => {
    try { seedSkillsAndResources(); } catch {}
  }, 750);
  try {
    if (fs.existsSync(SKILLS_PATH)) fs.watch(SKILLS_PATH, { persistent: false }, () => reseed());
  } catch {}
  try {
    if (fs.existsSync(RESOURCES_PATH)) fs.watch(RESOURCES_PATH, { persistent: false }, () => reseed());
  } catch {}
  // Initial seed
  try { seedSkillsAndResources(); } catch {}
}
