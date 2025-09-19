import db from '../services/db/index.js';

export function listUserResources(req, res){
  try {
    const userId = Number(req.params.userId);
    if (!userId) return res.status(400).json({ error: 'invalid userId' });
    const rows = db.prepare('SELECT * FROM user_resources WHERE user_id = ? ORDER BY created_at DESC').all(userId);
    res.json(rows.map(r => ({ id: r.id, url: r.url, title: r.title, notes: r.notes, skillKey: r.skill_key, created_at: r.created_at })));
  } catch (e) {
    res.status(500).json({ error: 'Failed to list user resources' });
  }
}

export function addUserResource(req, res){
  try {
    const userId = Number(req.params.userId);
    const { url, title, notes, skillKey } = req.body || {};
    if (!userId || !url) return res.status(400).json({ error: 'userId and url required' });
    const info = db.prepare('INSERT INTO user_resources (user_id, skill_key, url, title, notes) VALUES (?, ?, ?, ?, ?)')
      .run(userId, skillKey || null, url, title || null, notes || null);
    res.json({ ok: true, id: info.lastInsertRowid });
  } catch (e) {
    res.status(500).json({ error: 'Failed to add user resource' });
  }
}

export function deleteUserResource(req, res){
  try {
    const userId = Number(req.params.userId);
    const id = Number(req.params.id);
    if (!userId || !id) return res.status(400).json({ error: 'invalid params' });
    db.prepare('DELETE FROM user_resources WHERE id = ? AND user_id = ?').run(id, userId);
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: 'Failed to delete user resource' });
  }
}
