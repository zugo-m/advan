import db from '../services/db/index.js';

export function getFlags(req, res){
  try {
    const rows = db.prepare('SELECT key, enabled, payload_json, updated_at FROM feature_flags').all();
    const flags = rows.reduce((acc, r) => {
      acc[r.key] = { enabled: !!r.enabled, payload: r.payload_json ? JSON.parse(r.payload_json) : undefined, updatedAt: r.updated_at };
      return acc;
    }, {});
    res.json(flags);
  } catch (e) {
    res.status(500).json({ error: 'Failed to fetch flags' });
  }
}
