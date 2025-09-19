import db from '../services/db/index.js';

export function registerProfile(req, res) {
  const sessionUserId = req.user?.id;
  const { age, education, interests, strengths, experience, goals, label, pace, biasCareer, biasSkills } = req.body;
  const json = JSON.stringify({ age, education, interests, strengths, experience, goals, pace, biasCareer, biasSkills });

  if (!sessionUserId) return res.status(401).json({ error: 'Unauthorized' });

  const existing = db.prepare('SELECT id FROM users WHERE id = ?').get(sessionUserId);
  if (!existing) return res.status(404).json({ error: 'Session user not found' });
  db.prepare('UPDATE users SET profile_json = ?, label = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
    .run(json, label || null, sessionUserId);
  return res.json({ id: sessionUserId, updated: true });
}

export function getProfile(req, res) {
  const { id } = req.params;
  const row = db.prepare('SELECT id, profile_json, label, created_at, updated_at FROM users WHERE id = ?').get(id);
  if (!row) return res.status(404).json({ error: 'Profile not found' });
  res.json({ id: row.id, label: row.label || undefined, ...JSON.parse(row.profile_json), created_at: row.created_at, updated_at: row.updated_at });
}

export function listProfiles(req, res) {
  const rows = db.prepare('SELECT id, label, profile_json, created_at, updated_at FROM users ORDER BY updated_at DESC').all();
  const items = rows.map(r => ({ id: r.id, label: r.label || undefined, ...JSON.parse(r.profile_json), created_at: r.created_at, updated_at: r.updated_at }));
  res.json(items);
}

export function deleteProfile(req, res) {
  const { id } = req.params;
  const info = db.prepare('DELETE FROM users WHERE id = ?').run(id);
  if (info.changes === 0) return res.status(404).json({ error: 'Profile not found' });
  res.json({ deleted: true, id: Number(id) });
}
