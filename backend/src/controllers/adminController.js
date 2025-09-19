import db from '../services/db/index.js';

// Helpers
function nowISO(){ return new Date().toISOString(); }

// Skills
export function upsertSkill(req, res){
  try {
    const { key, name } = req.body || {};
    if (!key || !name) return res.status(400).json({ error: 'key and name required' });
    const existing = db.prepare('SELECT id FROM skills WHERE key = ?').get(key);
    if (existing) {
      db.prepare('UPDATE skills SET name = ? WHERE id = ?').run(name, existing.id);
      return res.json({ ok: true, id: existing.id, updated: true });
    }
    const info = db.prepare('INSERT INTO skills (key, name) VALUES (?, ?)').run(key, name);
    return res.json({ ok: true, id: info.lastInsertRowid, created: true });
  } catch (e) {
    res.status(500).json({ error: 'Failed to upsert skill', details: e?.message });
  }
}

// Resources
export function upsertResource(req, res){
  try {
    const { skillKey, url, title, type, provider, level, rating, free, duration_min } = req.body || {};
    if (!skillKey || !url) return res.status(400).json({ error: 'skillKey and url required' });
    const skill = db.prepare('SELECT id FROM skills WHERE key = ?').get(skillKey);
    if (!skill) return res.status(400).json({ error: 'skill not found' });
    const info = db.prepare('INSERT INTO resources (skill_id, url, title, type, provider, level, rating, free, duration_min) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run(skill.id, url, title || null, type || null, provider || null, level || null, rating ?? null, free ? 1 : 0, duration_min ?? null);
    return res.json({ ok: true, id: info.lastInsertRowid });
  } catch (e) {
    res.status(500).json({ error: 'Failed to upsert resource', details: e?.message });
  }
}

export function bulkUpsertResources(req, res){
  try {
    const { items } = req.body || {};
    if (!Array.isArray(items) || items.length === 0) return res.status(400).json({ error: 'items[] required' });
    const getSkill = (k) => db.prepare('SELECT id FROM skills WHERE key = ?').get(k)?.id;
    const stmt = db.prepare('INSERT INTO resources (skill_id, url, title, type, provider, level, rating, free, duration_min) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
    let count = 0;
    for (const it of items) {
      const sid = getSkill(it.skillKey);
      if (!sid) continue;
      stmt.run(sid, it.url, it.title || null, it.type || null, it.provider || null, it.level || null, it.rating ?? null, it.free ? 1 : 0, it.duration_min ?? null);
      count++;
    }
    res.json({ ok: true, count });
  } catch (e) {
    res.status(500).json({ error: 'Failed bulk upsert resources', details: e?.message });
  }
}

// Assessments
export function createAssessment(req, res){
  try {
    const { name, role } = req.body || {};
    if (!name) return res.status(400).json({ error: 'name required' });
    const info = db.prepare('INSERT INTO assessments (name, role) VALUES (?, ?)').run(name, role || null);
    res.json({ ok: true, id: info.lastInsertRowid });
  } catch (e) {
    res.status(500).json({ error: 'Failed to create assessment', details: e?.message });
  }
}

export function bulkUpsertQuestions(req, res){
  try {
    const { assessmentId, questions } = req.body || {};
    if (!assessmentId || !Array.isArray(questions) || questions.length === 0) return res.status(400).json({ error: 'assessmentId and questions[] required' });
    const exists = db.prepare('SELECT id FROM assessments WHERE id = ?').get(assessmentId);
    if (!exists) return res.status(400).json({ error: 'assessment not found' });
    const stmt = db.prepare('INSERT INTO questions (assessment_id, skill, prompt, choices_json, correct_index) VALUES (?, ?, ?, ?, ?)');
    let count = 0;
    for (const q of questions) {
      if (!q || !q.prompt || !Array.isArray(q.choices) || typeof q.correctIndex !== 'number') continue;
      stmt.run(assessmentId, q.skill || null, q.prompt, JSON.stringify(q.choices), q.correctIndex);
      count++;
    }
    res.json({ ok: true, count });
  } catch (e) {
    res.status(500).json({ error: 'Failed to upsert questions', details: e?.message });
  }
}
