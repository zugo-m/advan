import db from '../services/db/index.js';
import fs from 'fs';
import path from 'path';
import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();
const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const DEFAULT_MODEL = process.env.OLLAMA_MODEL || 'gemma3:1b';
const PROVIDER = (process.env.AI_PROVIDER || 'ollama').toLowerCase();

export function getAssessments(req, res){
  try {
    const { role } = req.query || {};
    const rows = role
      ? db.prepare('SELECT * FROM assessments WHERE role = ?').all(role)
      : db.prepare('SELECT * FROM assessments').all();
    const result = rows.map(a => ({ id: a.id, name: a.name, role: a.role }));
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: 'Failed to fetch assessments' });
  }
}

// --- Adaptive, model-first assessments (no pre-saved questions) ---

async function callModelJSON({ provider = PROVIDER, model = DEFAULT_MODEL, prompt, timeoutMs = 45000, openaiApiKey, anthropicApiKey, vertexApiKey, ollamaUrl }){
  const tryParseJson = (txt) => {
    const clean = String(txt || '').replace(/```json|```/g, '');
    const s = clean.indexOf('{'); const e = clean.lastIndexOf('}');
    return s>=0 && e>s ? JSON.parse(clean.slice(s, e+1)) : JSON.parse(clean);
  };
  if (provider === 'ollama'){
    const body = { model, prompt, stream: false, options: { temperature: 0.2 } };
    const url = (ollamaUrl || OLLAMA_URL);
    const { data } = await axios.post(`${url}/api/generate`, body, { timeout: timeoutMs });
    return tryParseJson(data?.response || '');
  }
  if (provider === 'openai'){
    const key = openaiApiKey || process.env.OPENAI_API_KEY;
    if (!key) throw new Error('OPENAI_API_KEY not set');
    const { data } = await axios.post('https://api.openai.com/v1/chat/completions', {
      model,
      temperature: 0.2,
      messages: [
        { role: 'system', content: 'You are a helpful assistant that returns STRICT JSON only.' },
        { role: 'user', content: prompt }
      ]
    }, { headers: { Authorization: `Bearer ${key}` }, timeout: timeoutMs });
    const msg = data?.choices?.[0]?.message?.content || '';
    return tryParseJson(msg);
  }
  if (provider === 'anthropic'){
    const key = anthropicApiKey || process.env.ANTHROPIC_API_KEY;
    if (!key) throw new Error('ANTHROPIC_API_KEY not set');
    const { data } = await axios.post('https://api.anthropic.com/v1/messages', {
      model,
      max_tokens: 1024,
      temperature: 0.2,
      messages: [ { role: 'user', content: prompt } ]
    }, {
      headers: {
        'x-api-key': key,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json'
      },
      timeout: timeoutMs
    });
    const msg = Array.isArray(data?.content) ? (data.content[0]?.text || '') : (data?.content || '');
    return tryParseJson(msg);
  }
  if (provider === 'vertex'){
    const key = vertexApiKey || process.env.VERTEX_API_KEY;
    if (!key) throw new Error('VERTEX_API_KEY not set');
    const vModel = model || process.env.VERTEX_MODEL || 'gemini-1.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(vModel)}:generateContent`;
    const { data } = await axios.post(url, {
      contents: [ { role: 'user', parts: [ { text: prompt } ] } ],
      generationConfig: { temperature: 0.2 }
    }, { headers: { 'x-goog-api-key': key }, timeout: timeoutMs });
    const msg = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    return tryParseJson(msg);
  }
  // Fallback: use Ollama
  const body = { model, prompt, stream: false, options: { temperature: 0.2 } };
  const { data } = await axios.post(`${(ollamaUrl||OLLAMA_URL)}/api/generate`, body, { timeout: timeoutMs });
  return tryParseJson(data?.response || '');
}

export async function generateAdaptiveAssessment(req, res){
  try {
    const { userId, model, provider, numQuestions = 10 } = req.body || {};
    if (!userId) return res.status(400).json({ error: 'userId required' });
    // Latest recommendation and plan
    const rec = db.prepare('SELECT * FROM recommendations WHERE user_id = ? ORDER BY created_at DESC LIMIT 1').get(userId);
    if (!rec) return res.status(400).json({ error: 'No plan found for user' });
    const data = JSON.parse(rec.result_json);
    const plan = Array.isArray(data.learningPlan) ? data.learningPlan : [];
    // Determine reached scope from progress (highest week with any done)
    const prog = db.prepare('SELECT week, done FROM progress WHERE user_id = ?').all(userId);
    const reached = prog.filter(p=>p.done).reduce((m,p)=> Math.max(m, Number(p.week)||0), 0) || 1;
    const upto = Math.min(reached, Math.max(1, plan.length));
    // Collect skills from weeks 1..upto (fallback to first career unknowns if none)
    const pickSkills = new Set();
    for (let i=0;i<upto;i++){
      const w = plan[i];
      const text = JSON.stringify(w||{}).toLowerCase();
      ['sql','python','pandas','tableau','excel','aws','ec2','s3','iam','linux','git','docker','react','html','css','testing','etl','airflow','data warehousing'].forEach(k=>{
        if (text.includes(k)) pickSkills.add(k);
      });
    }
    if (pickSkills.size === 0) {
      const top = data?.careers?.[0]?.skills || {};
      [...(top.coreUnknown||[]), ...(top.adjacentUnknown||[])].slice(0, 6).forEach(s=> pickSkills.add(String(s).toLowerCase()));
    }
    const skillsArr = Array.from(pickSkills).slice(0, 8);
    const p = `You are an expert assessment generator. RESPOND WITH JSON ONLY.\n\nINPUT:\n- Skills to assess: ${skillsArr.join(', ')}\n- Questions needed: ${numQuestions}\n\nOUTPUT JSON SHAPE (STRICT):\n{\n  "questions": [\n    {"skill": string, "prompt": string, "choices": [string, string, string, string]}\n  ]\n}\n\nRULES:\n- Create MULTIPLE-CHOICE questions ONLY (exactly 4 choices each).\n- Do NOT include correct answers or indices.\n- Prompts must be concise and unambiguous.\n- Ensure choices are plausible distractors for the skill.\n- Return ONLY JSON, no prose, no code fences.`;
    let json;
    try {
      json = await callModelJSON({ provider: (provider||PROVIDER), model: (model||DEFAULT_MODEL), prompt: p, timeoutMs: 45000, openaiApiKey: req.body?.openaiApiKey, anthropicApiKey: req.body?.anthropicApiKey, vertexApiKey: req.body?.vertexApiKey, ollamaUrl: req.body?.ollamaUrl });
    } catch (e) {
      // One quick retry with stricter wording
      const p2 = `Generate exactly ${numQuestions} MCQ items as JSON ONLY with fields (skill, prompt, choices[4]). Skills: ${skillsArr.join(', ')}.`;
      json = await callModelJSON({ provider: (provider||PROVIDER), model: (model||DEFAULT_MODEL), prompt: p2, timeoutMs: 30000, openaiApiKey: req.body?.openaiApiKey, anthropicApiKey: req.body?.anthropicApiKey, vertexApiKey: req.body?.vertexApiKey, ollamaUrl: req.body?.ollamaUrl });
    }
    let questions = Array.isArray(json?.questions) ? json.questions : [];

    const normalize = (arr) => {
      const out = [];
      for (let i = 0; i < arr.length; i++){
        const q = arr[i] || {};
        const skill = typeof q.skill === 'string' && q.skill.trim() ? q.skill : (skillsArr[i % Math.max(1, skillsArr.length)] || 'general');
        const promptTxt = typeof q.prompt === 'string' ? q.prompt.trim() : '';
        const choices = Array.isArray(q.choices) ? q.choices.filter(c=>typeof c === 'string' && c.trim()).slice(0,4) : [];
        if (promptTxt && choices.length === 4) {
          out.push({ skill, prompt: promptTxt, choices });
        }
      }
      return out;
    };

    let normalized = normalize(questions).slice(0, numQuestions);
    if (normalized.length < Math.min(5, numQuestions)){
      // Single repair pass: ask the model to fix missing choices and enforce shape
      const repairPrompt = `REPAIR JSON to ensure exactly ${numQuestions} MULTIPLE-CHOICE questions with 4 choices each. Respond JSON only.\nINPUT QUESTIONS: ${JSON.stringify(questions).slice(0, 4000)}\nOUTPUT SHAPE:\n{\n  "questions": [\n    {"skill": string, "prompt": string, "choices": [string, string, string, string]}\n  ]\n}`;
      const repaired = await callModelJSON({ provider: (provider||PROVIDER), model: (model||DEFAULT_MODEL), prompt: repairPrompt });
      const repairedQ = Array.isArray(repaired?.questions) ? repaired.questions : [];
      normalized = normalize(repairedQ).slice(0, numQuestions);
    }
    // Final guard: if still empty, return 400
    if (normalized.length === 0) return res.status(400).json({ error: 'Failed to generate valid MCQ questions. Please try again.' });
    // attach ephemeral ids
    const out = normalized.map((q, i) => ({ id: i+1, ...q }));
    res.json({ id: Date.now(), name: `Adaptive Assessment`, role: data?.careers?.[0]?.name || undefined, questions: out });
  } catch (e) {
    console.error('generateAdaptiveAssessment error', e);
    res.status(500).json({ error: 'Failed to generate adaptive assessment' });
  }
}

export async function gradeAdaptiveAssessment(req, res){
  try {
    const { userId, questions, answers, model, provider } = req.body || {};
    if (!userId || !Array.isArray(questions) || !Array.isArray(answers)) return res.status(400).json({ error: 'userId, questions, answers required' });
    // Compact and truncate payload to avoid timeouts on small local models
    const qCompact = questions.map((q, i) => ({
      idx: i,
      skill: q.skill,
      prompt: String(q.prompt || '').slice(0, 160),
      choices: Array.isArray(q.choices) ? q.choices.map(c => String(c).slice(0, 80)).slice(0,4) : []
    }));
    const aCompact = answers.map(a => ({ idx: a.id != null ? (questions.findIndex(q=>q.id===a.id)) : a.idx, choiceIndex: a.choiceIndex }));
    const p = `You are an expert grader. RESPOND WITH JSON ONLY.\n\nINPUT:\n- Questions: ${JSON.stringify(qCompact)}\n- User Answers: ${JSON.stringify(aCompact)}\n\nOUTPUT JSON SHAPE:\n{\n  "results": [\n    {"idx": number, "correctIndex": number, "isCorrect": boolean, "explanation": string}\n  ],\n  "overall": {"scorePct": number}\n}\n\nRULES:\n- Determine correct index for each question independently.\n- Compare with user choiceIndex to set isCorrect.\n- Provide a brief explanation per question.\n- Compute scorePct as percentage correct.`;
    let json;
    try {
      json = await callModelJSON({ provider: (provider||PROVIDER), model: (model||DEFAULT_MODEL), prompt: p, timeoutMs: 45000, openaiApiKey: req.body?.openaiApiKey, anthropicApiKey: req.body?.anthropicApiKey, ollamaUrl: req.body?.ollamaUrl });
    } catch (err) {
      // Graceful timeout response
      if (err?.code === 'ECONNABORTED') {
        return res.status(504).json({ error: 'Model grading timed out. Please try again or switch provider/model.' });
      }
      throw err;
    }
    const results = Array.isArray(json?.results) ? json.results : [];
    const correct = results.filter(r => r?.isCorrect).length;
    const scorePct = Math.round(((json?.overall?.scorePct != null ? json.overall.scorePct : (correct/(questions.length||1))*100)));
    // Aggregate per-skill scores using original questions' skill field
    const perSkill = {};
    for (const r of results){
      const idx = Number(r?.idx);
      if (Number.isNaN(idx) || idx < 0 || idx >= questions.length) continue;
      const sk = (questions[idx]?.skill || 'general').toString();
      if (!perSkill[sk]) perSkill[sk] = { total: 0, correct: 0 };
      perSkill[sk].total += 1;
      if (r?.isCorrect) perSkill[sk].correct += 1;
    }
    const perSkillScores = Object.fromEntries(Object.entries(perSkill).map(([k, v]) => [k, Math.round(((v.correct||0)/((v.total||1)))*100)]));
    // Optionally persist attempt summary (no pre-saved questions required)
    const info = db.prepare('INSERT INTO attempts (user_id, assessment_id, score, details_json) VALUES (?, ?, ?, ?)')
      .run(userId, 0, scorePct, JSON.stringify({ model: (provider||PROVIDER)+':'+(model||DEFAULT_MODEL), results, perSkillScores }));
    res.json({ ok: true, score: scorePct, results, perSkillScores, attemptId: info.lastInsertRowid });
  } catch (e) {
    console.error('gradeAdaptiveAssessment error', e);
    res.status(500).json({ error: 'Failed to grade assessment' });
  }
}

export function getAssessmentQuestions(req, res){
  try {
    const { id } = req.params;
    const assess = db.prepare('SELECT * FROM assessments WHERE id = ?').get(id);
    if (!assess) return res.status(404).json({ error: 'Assessment not found' });
    const qs = db.prepare('SELECT * FROM questions WHERE assessment_id = ?').all(id);
    const out = qs.map(q => ({ id: q.id, skill: q.skill, prompt: q.prompt, choices: JSON.parse(q.choices_json) }));
    res.json({ id: assess.id, name: assess.name, role: assess.role, questions: out });
  } catch (e) {
    res.status(500).json({ error: 'Failed to fetch questions' });
  }
}

export function submitAssessment(req, res){
  try {
    const { userId, assessmentId, answers } = req.body || {};
    if (!userId || !assessmentId || !Array.isArray(answers)) return res.status(400).json({ error: 'userId, assessmentId, answers required' });
    const qs = db.prepare('SELECT * FROM questions WHERE assessment_id = ?').all(assessmentId);
    const byId = new Map(qs.map(q => [q.id, q]));
    let correct = 0;
    const perSkill = {};
    answers.forEach(a => {
      const q = byId.get(a.id);
      if (!q) return;
      const isCorrect = Number(a.choiceIndex) === Number(q.correct_index);
      if (isCorrect) correct++;
      const sk = q.skill || 'general';
      perSkill[sk] = perSkill[sk] || { total: 0, correct: 0 };
      perSkill[sk].total++;
      if (isCorrect) perSkill[sk].correct++;
    });
    const score = Math.round((correct / (qs.length || 1)) * 100);
    const details = { perSkill };
    const info = db.prepare('INSERT INTO attempts (user_id, assessment_id, score, details_json) VALUES (?, ?, ?, ?)')
      .run(userId, assessmentId, score, JSON.stringify(details));
    res.json({ score, skillScores: Object.fromEntries(Object.entries(perSkill).map(([k, v]) => [k, Math.round((v.correct/(v.total||1))*100)])), attemptId: info.lastInsertRowid });
  } catch (e) {
    res.status(500).json({ error: 'Failed to submit assessment' });
  }
}

export function adaptPlan(req, res){
  try {
    const { userId, attemptId } = req.body || {};
    if (!userId) return res.status(400).json({ error: 'userId required' });
    // Fetch latest attempt if not provided
    let attempt = attemptId ? db.prepare('SELECT * FROM attempts WHERE id = ?').get(attemptId) : db.prepare('SELECT * FROM attempts WHERE user_id = ? ORDER BY created_at DESC LIMIT 1').get(userId);
    if (!attempt) return res.status(400).json({ error: 'No assessment attempt found' });
    const details = attempt.details_json ? JSON.parse(attempt.details_json) : { perSkill: {} };

    // Fetch latest recommendation for user
    const rec = db.prepare('SELECT * FROM recommendations WHERE user_id = ? ORDER BY created_at DESC LIMIT 1').get(userId);
    if (!rec) return res.status(400).json({ error: 'No existing plan to adapt' });
    const data = JSON.parse(rec.result_json);
    const plan = Array.isArray(data.learningPlan) ? data.learningPlan : [];

    // Determine weakest skills (lowest percentages)
    const entries = Object.entries(details.perSkill || {}).map(([k, v]) => ({ skill: k, pct: Math.round(((v.correct||0)/((v.total||1)))*100) }));
    entries.sort((a,b)=>a.pct-b.pct);
    const weak = entries.filter(e => e.pct < 70).slice(0, 3).map(e => e.skill);

    // Attach weak skills focus to next two weeks
    const resPath = path.resolve(process.cwd(), 'backend/src/services/ai/resources.json');
    const resourceMap = fs.existsSync(resPath) ? JSON.parse(fs.readFileSync(resPath, 'utf-8')) : {};
    const getLinks = (skill) => {
      const links = resourceMap[skill] || resourceMap[(skill||'').trim()] || [];
      const arr = Array.isArray(links) ? links.slice(0, 2) : [];
      return arr; // allowlist is already applied in generation; here we trust curated resources
    };

    const now = new Date();
    const upcomingIdx = 0; // adapt from week 1 in the stored plan
    for (let i = 0; i < Math.min(2, plan.length - upcomingIdx); i++) {
      const w = plan[upcomingIdx + i];
      const focus = weak[i] || weak[0] || 'fundamentals';
      const links = getLinks(focus);
      const cap = 5;
      const tasks = [
        `Study ${focus} — ${links[0] || ''}`.trim(),
        `Practice ${focus} with 2–3 problems — ${links[1] || ''}`.trim(),
        `Build a mini demo using ${focus}`,
        `Write notes summarizing ${focus}`
      ].slice(0, cap);
      const milestones = [
        `Complete a mini project using ${focus}`,
        `Review ${focus} fundamentals`
      ];
      plan[upcomingIdx + i] = { week: w.week, milestones, tasks };
    }

    data.learningPlan = plan;
    // Persist adapted recommendation
    db.prepare('INSERT INTO recommendations (user_id, result_json) VALUES (?, ?)').run(userId, JSON.stringify(data));

    // Optionally reset progress for adapted weeks: Keep as-is to avoid wiping user's progress unexpectedly

    res.json({ ok: true, learningPlan: data.learningPlan });
  } catch (e) {
    res.status(500).json({ error: 'Failed to adapt plan' });
  }
}

// Auto-adapt using recent weekly check-ins and actual completion/time-on-task
export function adaptPlanAuto(req, res){
  try {
    const { userId } = req.body || {};
    if (!userId) return res.status(400).json({ error: 'userId required' });
    // Latest learning plan
    const rec = db.prepare('SELECT * FROM recommendations WHERE user_id = ? ORDER BY created_at DESC LIMIT 1').get(userId);
    if (!rec) return res.status(400).json({ error: 'No existing plan to adapt' });
    const data = JSON.parse(rec.result_json);
    const plan = Array.isArray(data.learningPlan) ? data.learningPlan : [];

    // Compute recent completion rate and time-on-task from progress
    const progress = db.prepare('SELECT week, kind, item_index, done, time_spent_min FROM progress WHERE user_id = ?').all(userId);
    const byWeek = new Map();
    for (const p of progress) {
      const w = p.week;
      const e = byWeek.get(w) || { total: 0, done: 0, minutes: 0 };
      e.total += 1;
      if (p.done) e.done += 1;
      e.minutes += (p.time_spent_min || 0);
      byWeek.set(w, e);
    }
    // Latest check-in (if any)
    const check = db.prepare('SELECT * FROM weekly_checkins WHERE user_id = ? ORDER BY created_at DESC LIMIT 1').get(userId);
    const signal = (check?.rating) || 'ok';

    // Derive scale factor: base on completion and signal
    // completion across earliest 2 weeks present
    const weeks = Array.from(byWeek.keys()).sort((a,b)=>a-b).slice(0, 2);
    let comp = 1.0;
    if (weeks.length) {
      let t=0,d=0; for (const w of weeks){ const e=byWeek.get(w); t+=e.total||0; d+=e.done||0; }
      comp = t ? d/t : 1.0;
    }
    let scale = 1.0;
    if (signal === 'hard' || comp < 0.5) scale = 0.7;
    else if (signal === 'easy' && comp > 0.8) scale = 1.2;

    // Apply scaling to next two weeks
    const startIdx = 0;
    for (let i=0;i<Math.min(2, plan.length-startIdx);i++){
      const w = plan[startIdx+i];
      const tasks = Array.isArray(w.tasks) ? w.tasks : (w.tasks ? [w.tasks] : []);
      const milestones = Array.isArray(w.milestones) ? w.milestones : (w.milestones ? [w.milestones] : []);
      const baseCap = tasks.length || 6;
      const newCap = Math.max(3, Math.min(8, Math.round(baseCap * scale)));
      const newTasks = tasks.slice(0, newCap);
      plan[startIdx+i] = { week: w.week, milestones, tasks: newTasks };
    }

    data.learningPlan = plan;
    db.prepare('INSERT INTO recommendations (user_id, result_json) VALUES (?, ?)').run(userId, JSON.stringify(data));
    return res.json({ ok: true, learningPlan: plan });
  } catch (e) {
    return res.status(500).json({ error: 'Failed to auto-adapt plan' });
  }
}
