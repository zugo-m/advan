import db from '../services/db/index.js';

function key(userId, week, kind, item_index) {
  return { user_id: userId, week, kind, item_index };
}

export function getProgress(req, res) {
  const userId = Number(req.params.userId);
  const rows = db.prepare('SELECT week, kind, item_index, text, done, time_spent_min, completed_at FROM progress WHERE user_id = ? ORDER BY week, kind, item_index').all(userId);
  res.json(rows);
}

export function upsertProgress(req, res) {
  const userId = Number(req.params.userId);
  const items = Array.isArray(req.body?.items) ? req.body.items : [];
  const insert = db.prepare('INSERT INTO progress (user_id, week, kind, item_index, text, done, completed_at) VALUES (@user_id, @week, @kind, @item_index, @text, @done, CASE WHEN @done=1 THEN CURRENT_TIMESTAMP ELSE NULL END)');
  const update = db.prepare('UPDATE progress SET text=@text, done=@done, completed_at=CASE WHEN @done=1 THEN COALESCE(completed_at, CURRENT_TIMESTAMP) ELSE NULL END, updated_at=CURRENT_TIMESTAMP WHERE user_id=@user_id AND week=@week AND kind=@kind AND item_index=@item_index');
  const selectOne = db.prepare('SELECT id FROM progress WHERE user_id=@user_id AND week=@week AND kind=@kind AND item_index=@item_index');

  const trx = db.transaction((items) => {
    for (const it of items) {
      const base = key(userId, Number(it.week), it.kind, Number(it.item_index));
      const existing = selectOne.get(base);
      const payload = { ...base, text: String(it.text || ''), done: it.done ? 1 : 0 };
      if (existing) update.run(payload); else insert.run(payload);
    }
  });

  trx(items);
  return res.json({ ok: true, count: items.length });
}

export function resetProgressForPlan(userId, learningPlan) {
  // Remove old records for this user and seed from plan (weeks 1..n)
  const del = db.prepare('DELETE FROM progress WHERE user_id = ?');
  const ins = db.prepare('INSERT INTO progress (user_id, week, kind, item_index, text, done) VALUES (?, ?, ?, ?, ?, 0)');
  const trx = db.transaction(() => {
    del.run(userId);
    const plan = Array.isArray(learningPlan) ? learningPlan : [];
    for (const w of plan) {
      const week = typeof w.week === 'number' ? w.week : 0;
      const milestones = Array.isArray(w.milestones) ? w.milestones : (typeof w.milestones === 'string' && w.milestones ? [w.milestones] : []);
      const tasks = Array.isArray(w.tasks) ? w.tasks : (typeof w.tasks === 'string' && w.tasks ? [w.tasks] : []);
      milestones.forEach((m, idx) => ins.run(userId, week, 'milestone', idx, String(m)) );
      tasks.forEach((t, idx) => ins.run(userId, week, 'task', idx, String(t)) );
    }
  });
  trx();
}
