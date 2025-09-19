import db from '../services/db/index.js';

export function postCheckin(req, res){
  try {
    const { userId, week, rating, blockers } = req.body || {};
    if (!userId || !week || !['easy','ok','hard'].includes(String(rating))) return res.status(400).json({ error: 'userId, week, rating required' });
    const stmt = db.prepare('INSERT INTO weekly_checkins (user_id, week, rating, blockers) VALUES (?, ?, ?, ?) ON CONFLICT(user_id, week) DO UPDATE SET rating=excluded.rating, blockers=excluded.blockers, created_at=CURRENT_TIMESTAMP');
    stmt.run(Number(userId), Number(week), String(rating), blockers || null);
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: 'Failed to submit check-in' });
  }
}

export function getCheckins(req, res){
  try {
    const userId = Number(req.params.userId);
    const { week } = req.query || {};
    if (!userId) return res.status(400).json({ error: 'userId required' });
    if (week) {
      const row = db.prepare('SELECT * FROM weekly_checkins WHERE user_id = ? AND week = ?').get(userId, Number(week));
      return res.json(row || null);
    }
    const rows = db.prepare('SELECT * FROM weekly_checkins WHERE user_id = ? ORDER BY created_at DESC').all(userId);
    res.json(rows);
  } catch (e) {
    res.status(500).json({ error: 'Failed to fetch check-ins' });
  }
}
