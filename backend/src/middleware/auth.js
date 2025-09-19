import cookieParser from 'cookie-parser';
import crypto from 'crypto';
import db from '../services/db/index.js';

const SESSION_COOKIE = 'ska_sess';
const SESSION_TTL_DAYS = Number(process.env.SESSION_TTL_DAYS || 30);
const isProd = process.env.NODE_ENV === 'production';

export function sessionCookieParser(secret){
  return cookieParser(secret || process.env.SESSION_SECRET || 'dev-secret-change-me');
}

export function requireAuth(req, res, next){
  try {
    const token = req.signedCookies?.[SESSION_COOKIE] || req.cookies?.[SESSION_COOKIE];
    if (!token) return res.status(401).json({ error: 'Unauthorized' });
    const row = db.prepare('SELECT user_id, expires_at FROM sessions WHERE token = ?').get(token);
    if (!row) return res.status(401).json({ error: 'Invalid session' });
    if (row.expires_at && new Date(row.expires_at).getTime() < Date.now()) return res.status(401).json({ error: 'Session expired' });
    // touch last_seen
    try { db.prepare('UPDATE sessions SET last_seen_at = CURRENT_TIMESTAMP WHERE token = ?').run(token); } catch {}
    req.user = { id: row.user_id };
    next();
  } catch (e) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
}

export function setSessionCookie(res, token){
  const maxAge = SESSION_TTL_DAYS * 24 * 60 * 60 * 1000;
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    signed: true,
    maxAge
  });
}

export function createSessionForUser(userId){
  const token = crypto.randomBytes(24).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000).toISOString();
  db.prepare('INSERT INTO sessions (user_id, token, expires_at) VALUES (?, ?, ?)').run(userId, token, expiresAt);
  return token;
}

export function ensureUserParamMatches(paramName = 'userId'){
  return function(req, res, next){
    try {
      const param = req.params?.[paramName];
      if (!req.user?.id) return res.status(401).json({ error: 'Unauthorized' });
      if (String(param) !== String(req.user.id)) return res.status(403).json({ error: 'Forbidden' });
      next();
    } catch {
      return res.status(403).json({ error: 'Forbidden' });
    }
  };
}
