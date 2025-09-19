import db from '../services/db/index.js';

export function postEvent(req, res){
  try {
    const { userId, type, payload } = req.body || {};
    if (!type || typeof type !== 'string') return res.status(400).json({ error: 'type is required' });
    const stmt = db.prepare('INSERT INTO events (user_id, type, payload_json) VALUES (?, ?, ?)');
    const info = stmt.run(userId || null, type, payload ? JSON.stringify(payload) : null);
    res.json({ ok: true, id: info.lastInsertRowid });
  } catch (e) {
    res.status(500).json({ error: 'Failed to log event' });
  }
}

export function getEvents(req, res){
  try {
    const { type, limit = 100 } = req.query || {};
    const q = type ? db.prepare('SELECT * FROM events WHERE type = ? ORDER BY created_at DESC LIMIT ?') : db.prepare('SELECT * FROM events ORDER BY created_at DESC LIMIT ?');
    const rows = type ? q.all(type, Number(limit)) : q.all(Number(limit));
    res.json(rows.map(r => ({ ...r, payload: r.payload_json ? JSON.parse(r.payload_json) : undefined })));
  } catch (e) {
    res.status(500).json({ error: 'Failed to fetch events' });
  }
}
