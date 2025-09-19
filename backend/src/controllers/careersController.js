import db from '../services/db/index.js';

export function listCareers(req, res) {
  const careers = db.prepare('SELECT id, name, description FROM careers ORDER BY name').all();
  const skills = db.prepare('SELECT career_id, name, type FROM career_skills').all();
  const grouped = careers.map(c => ({
    ...c,
    skills: skills.filter(s => s.career_id === c.id)
  }));
  res.json(grouped);
}
