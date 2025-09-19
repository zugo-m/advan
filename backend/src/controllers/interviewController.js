import fs from 'fs';
import path from 'path';
import db from '../services/db/index.js';

export function listAttempts(req, res){
  try {
    const userId = Number(req.params.userId);
    if (!userId) return res.status(400).json({ error: 'userId required' });
    const rows = db.prepare('SELECT id, user_id, question, transcript_text, file_path, score_json, created_at FROM interview_attempts WHERE user_id = ? ORDER BY created_at DESC').all(userId);
    res.json(rows.map(r => ({ ...r, score: r.score_json ? JSON.parse(r.score_json) : null })));
  } catch (e) {
    res.status(500).json({ error: 'Failed to fetch attempts' });
  }
}

export function uploadAttemptMeta(req, res){
  try {
    const { userId, question, transcript } = req.body || {};
    const file = req.file; // optional
    if (!userId) return res.status(400).json({ error: 'userId required' });
    const filePath = file ? file.path.replace(/\\/g, '/') : null;
    const info = db.prepare('INSERT INTO interview_attempts (user_id, question, transcript_text, file_path) VALUES (?, ?, ?, ?)')
      .run(Number(userId), question || null, transcript || null, filePath);
    res.json({ ok: true, attemptId: info.lastInsertRowid, filePath });
  } catch (e) {
    res.status(500).json({ error: 'Failed to upload attempt' });
  }
}

export function scoreAttempt(req, res){
  try {
    const { attemptId, transcript, rubricKey } = req.body || {};
    let text = transcript;
    let row = null;
    if (attemptId) {
      row = db.prepare('SELECT * FROM interview_attempts WHERE id = ?').get(attemptId);
      if (!row) return res.status(404).json({ error: 'Attempt not found' });
      text = text || row.transcript_text || '';
    }
    if (!text || String(text).trim().length === 0) return res.status(400).json({ error: 'transcript text required (direct or via attemptId)' });

    // Simple rubric scoring heuristic while a proper model is unavailable
    const t = String(text);
    const len = t.split(/\s+/).length;
    const hasSTAR = ['situation','task','action','result'].some(k => t.toLowerCase().includes(k));
    const clarity = Math.min(100, 40 + Math.round(len / 5));
    const structure = Math.min(100, hasSTAR ? 85 : 60);
    const depth = Math.min(100, 30 + Math.round(len / 4));
    const score = {
      rubric: rubricKey || 'default',
      categories: {
        communication: clarity,
        structure,
        technicalDepth: depth
      },
      overall: Math.round((clarity + structure + depth) / 3),
      feedback: {
        summary: 'Automated heuristic feedback. For best results, include Situation, Task, Action, Result (STAR).',
        tips: [
          hasSTAR ? 'Good job referencing STAR. Keep it concise.' : 'Try structuring your answer using STAR (Situation, Task, Action, Result).',
          len < 80 ? 'Provide more detail and examples to improve depth.' : 'Nice level of detail; ensure you stay within time limits.',
          'Practice speaking clearly, vary your pace, and avoid fillers.'
        ]
      }
    };

    if (attemptId) {
      db.prepare('UPDATE interview_attempts SET score_json = ? WHERE id = ?').run(JSON.stringify(score), attemptId);
    }

    res.json({ ok: true, score });
  } catch (e) {
    res.status(500).json({ error: 'Failed to score attempt' });
  }
}
