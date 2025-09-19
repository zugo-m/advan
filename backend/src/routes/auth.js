import { Router } from 'express';
import db from '../services/db/index.js';
import { createSessionForUser, setSessionCookie } from '../middleware/auth.js';

export const router = Router();

router.post('/auth/guest', (req, res) => {
  try {
    // If a valid session exists, refresh last_seen and return
    const token = req.signedCookies?.ska_sess || req.cookies?.ska_sess;
    if (token) {
      const row = db.prepare('SELECT user_id FROM sessions WHERE token = ?').get(token);
      if (row) {
        try { db.prepare('UPDATE sessions SET last_seen_at = CURRENT_TIMESTAMP WHERE token = ?').run(token); } catch {}
        return res.json({ ok: true, userId: row.user_id, reused: true });
      }
    }
    // Create a minimal user and session
    const info = db.prepare('INSERT INTO users (profile_json, label) VALUES (?, ?)').run('{}', null);
    const userId = Number(info.lastInsertRowid);
    const newToken = createSessionForUser(userId);
    setSessionCookie(res, newToken);
    return res.json({ ok: true, userId, reused: false });
  } catch (e) {
    return res.status(500).json({ error: 'Failed to create guest session' });
  }
});
