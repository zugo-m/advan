import db from '../services/db/index.js';

export function getResources(req, res){
  try {
    const skillQ = (req.query.skill || '').toString().trim();
    if (!skillQ) return res.json([]);
    // Try match by skills.key exact, else name LIKE
    let skill = db.prepare('SELECT * FROM skills WHERE key = ?').get(skillQ.toLowerCase());
    if (!skill) {
      skill = db.prepare('SELECT * FROM skills WHERE LOWER(name) LIKE ?').get(`%${skillQ.toLowerCase()}%`);
    }
    if (!skill) return res.json([]);
    const rows = db.prepare('SELECT * FROM resources WHERE skill_id = ? ORDER BY rating DESC NULLS LAST, free DESC').all(skill.id);
    const avgStmt = db.prepare('SELECT AVG(rating) as avg, COUNT(*) as count FROM resource_ratings WHERE resource_id = ?');
    const out = rows.map(r => {
      const agg = avgStmt.get(r.id) || { avg: null, count: 0 };
      return {
        id: r.id,
        url: r.url,
        title: r.title,
        type: r.type,
        provider: r.provider,
        level: r.level,
        rating: r.rating,
        avg_rating: agg?.avg ? Math.round(agg.avg * 10)/10 : null,
        ratings_count: agg?.count || 0,
        free: !!r.free,
        duration_min: r.duration_min
      };
    });
    res.json(out);
  } catch (e) {
    res.status(500).json({ error: 'Failed to fetch resources' });
  }
}

export function rateResource(req, res){
  try {
    const resourceId = Number(req.params.id);
    const { rating } = req.body || {};
    const userId = req.user?.id;
    if (!resourceId || !userId || !rating) return res.status(400).json({ error: 'resourceId, rating required' });
    const r = Number(rating);
    if (!(r >= 1 && r <= 5)) return res.status(400).json({ error: 'rating must be 1..5' });
    const upsert = db.prepare('INSERT INTO resource_ratings (resource_id, user_id, rating) VALUES (?, ?, ?) ON CONFLICT(resource_id, user_id) DO UPDATE SET rating=excluded.rating');
    upsert.run(resourceId, userId, r);
    const agg = db.prepare('SELECT AVG(rating) as avg, COUNT(*) as count FROM resource_ratings WHERE resource_id = ?').get(resourceId) || { avg: null, count: 0 };
    res.json({ ok: true, avg: agg?.avg ? Math.round(agg.avg * 10)/10 : null, count: agg?.count || 0 });
  } catch (e) {
    res.status(500).json({ error: 'Failed to rate resource' });
  }
}

export function getSkillPrereqs(req, res){
  try {
    const key = (req.params.key || '').toString().trim().toLowerCase();
    if (!key) return res.json([]);
    const skill = db.prepare('SELECT id, name FROM skills WHERE key = ?').get(key);
    if (!skill) return res.json([]);
    const rows = db.prepare('SELECT s2.key as key, s2.name as name FROM skill_prereqs sp JOIN skills s1 ON sp.skill_id = s1.id JOIN skills s2 ON sp.depends_on_skill_id = s2.id WHERE sp.skill_id = ?').all(skill.id);
    res.json(rows || []);
  } catch (e) {
    res.status(500).json({ error: 'Failed to fetch prerequisites' });
  }
}
