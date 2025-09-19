// Extra strip to catch residual label-like items that slipped through model output
function stripLabelLike(arr, { bucket = 'unknown' } = {}){
  const roleOrLabel = new Set(['ui/ux','frontend developer','backend developer','data analyst','bi','ml engineer','ai','project','projects','portfolio','resume']);
  const soft = new Set(['problem solving','problem-solving','analytical thinking','attention to detail','communication','structured thinking','ownership']);
  const foundations = new Set(['git','linux basics','sql basics','system design basics','algorithms','data structures','sdlc','software development lifecycle']);
  return (arr || []).filter(s => {
    const k = String(s || '').trim().toLowerCase();
    if (!k) return false;
    if (roleOrLabel.has(k) || soft.has(k)) return false; // drop everywhere
    if (bucket === 'unknown' && foundations.has(k)) return false; // drop foundations only from Unknown
    return true;
  });
}
import db from '../services/db/index.js';
import { generateRecommendationsUnified as generateRecommendations } from '../services/ai/provider.js';
import { resetProgressForPlan } from './progressController.js';
import axios from 'axios';
import dotenv from 'dotenv';
import { buildPrompt } from '../services/ai/prompts.js';
import { AIResponse, evaluateQuality } from '../services/ai/schema.js';
import { normalizeBuckets } from '../services/ai/skills.js';
import fs from 'fs';
import path from 'path';

dotenv.config();
const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'gemma3:1b';
const OLLAMA_TIMEOUT_MS = Number(process.env.OLLAMA_TIMEOUT_MS || 180000);
const CAREER_DIVERSITY_JACCARD = Math.max(0, Math.min(1, Number(process.env.CAREER_DIVERSITY_JACCARD || 0.65)));

// Domain allowlist for resource links
const DOMAIN_ALLOWLIST = new Set([
  'developer.mozilla.org',
  'www.freecodecamp.org',
  'freecodecamp.org',
  'www.w3schools.com',
  'www.khanacademy.org',
  'khanacademy.org',
  'www.coursera.org',
  'coursera.org',
  'www.udemy.com',
  'udemy.com',
  'www.youtube.com',
  'youtube.com',
  'youtu.be',
  'www.codecademy.com',
  'codecademy.com',
  'roadmap.sh'
]);

function isAllowedUrl(u){
  try {
    const url = new URL(u);
    const host = url.hostname.toLowerCase();
    return Array.from(DOMAIN_ALLOWLIST).some(d => host === d || host.endsWith('.' + d));
  } catch {
    return false;
  }
}

// Basic, provider-agnostic constraint validation for careers/skills
function checkCareerConstraints(ai, profile){
  const issues = [];
  const careers = Array.isArray(ai?.careers) ? ai.careers : [];
  if (!careers.length) issues.push('No careers returned');
  const userSkills = Array.isArray(profile?.skills) ? profile.skills.filter(s => s?.name).map(s => String(s.name).toLowerCase()) : [];
  const resumeText = String(profile?.resumeText || '').toLowerCase();
  const resumeSignals = /(git|linux|excel|sql|python|tableau|aws|ec2|s3|iam|docker|kubernetes|figma|wireframing|statistics)/.test(resumeText);
  careers.forEach((c, idx) => {
    const s = c?.skills || {};
    const coreUnknown = Array.isArray(s.coreUnknown) ? s.coreUnknown : [];
    const adjUnknown = Array.isArray(s.adjacentUnknown) ? s.adjacentUnknown : [];
    if (coreUnknown.length < 5) issues.push(`Career ${idx+1} coreUnknown < 5`);
    if (adjUnknown.length < 4) issues.push(`Career ${idx+1} adjacentUnknown < 4`);
    const coreKnown = Array.isArray(s.coreKnown) ? s.coreKnown : [];
    const adjKnown = Array.isArray(s.adjacentKnown) ? s.adjacentKnown : [];
    const knownTotal = coreKnown.length + adjKnown.length;
    if ((userSkills.length > 0 || resumeSignals) && knownTotal === 0) {
      issues.push(`Career ${idx+1} has 0 Known despite user-provided skills/resume signals`);
    }
  });
  // Plan constraints: require at least some milestones/tasks across the plan
  const plan = Array.isArray(ai?.learningPlan) ? ai.learningPlan : [];
  const totalItems = plan.reduce((acc, w) => acc + (Array.isArray(w?.milestones) ? w.milestones.length : 0) + (Array.isArray(w?.tasks) ? w.tasks.length : 0), 0);
  if (plan.length === 0 || totalItems < Math.max(10, plan.length * 2)) {
    issues.push('Learning plan too sparse or empty');
  }
  return { ok: issues.length === 0, issues };
}

async function attemptRepairWithModel(profile, opts, prior, issues){
  const repairProfile = { ...profile, __repairAttempt: true, __priorOutput: prior, __repairIssues: issues };
  try {
    const fixed = await generateRecommendations(repairProfile, opts);
    return { ai: fixed, repaired: true, error: null };
  } catch (e){
    return { ai: prior, repaired: false, error: e };
  }
}

// Remove near-duplicate careers by skill overlap (provider-agnostic, model-first)
function dedupeSimilarCareers(careers, threshold = 0.65){
  const arr = Array.isArray(careers) ? [...careers] : [];
  const toSet = (c) => {
    const s = c?.skills || {};
    const core = [].concat(s.coreKnown || [], s.coreUnknown || []);
    const adj = [].concat(s.adjacentKnown || [], s.adjacentUnknown || []);
    const all = new Set([...core, ...adj].map(x => String(x).toLowerCase()));
    return all;
  };
  const kept = [];
  for (const c of arr){
    const setC = toSet(c);
    let similar = false;
    for (const k of kept){
      const setK = toSet(k);
      const inter = new Set([...setC].filter(x => setK.has(x)));
      const union = new Set([...setC, ...setK]);
      const j = union.size ? (inter.size / union.size) : 0;
      if (j >= threshold) { similar = true; break; }
    }
    if (!similar) kept.push(c);
  }
  return kept;
}

// Top-up unknown buckets with role-specific seeds when too sparse
function topUpUnknowns(buckets, roleName = ''){
  const out = { ...buckets };
  const seeded = seedRoleSkills(roleName);
  const addUnique = (arr, seeds, cap) => {
    const set = new Set((arr || []).map(s => String(s)));
    const result = [...(arr || [])];
    for (const s of seeds || []){
      const k = String(s);
      if (!k) continue;
      if (set.has(k)) continue;
      result.push(k);
      set.add(k);
      if (result.length >= cap) break;
    }
    return result;
  };
  // ensure at least 3 core unknowns and 2 adjacent unknowns
  out.coreUnknown = addUnique(out.coreUnknown, seeded.coreUnknown, Math.max(3, (out.coreUnknown||[]).length));
  out.adjacentUnknown = addUnique(out.adjacentUnknown, seeded.adjacentUnknown, Math.max(2, (out.adjacentUnknown||[]).length));
  return out;
}

// Labels that should never be treated as concrete skills
const SKILL_LABEL_BLACKLIST = new Set([
  // roles / labels
  'data analyst','business intelligence','bi','ml engineer','machine learning engineer','ai','ai specialist',
  'backend developer','frontend developer','api specialist','devops engineer','software engineer','full-stack developer','full stack developer',
  // vague or soft skills
  'analytical thinking','attention to detail','problem solving','problem-solving','determination','communication','teamwork',
  'math foundation','mathematics','logical thinking','structured thinking','ownership',
  // dataset or resume phrases
  'excel dashboards','college projects','college api project','portfolio','resume','projects','project',
  // foundational tools we don’t want as gaps (can still appear in plan tasks)
  'linux basics','git','api','apis','system design basics','sql basics'
]);

// If a priority career name is present, move it to the front while keeping order of others
function reorderByPriority(priorityName, careers){
  const name = String(priorityName || '').trim().toLowerCase();
  if (!name) return careers;
  const arr = Array.isArray(careers) ? [...careers] : [];
  const idx = arr.findIndex(c => String(c?.name||'').trim().toLowerCase() === name);
  if (idx > 0) {
    const [item] = arr.splice(idx, 1);
    arr.unshift(item);
  }
  return arr;
}

// Ensure Known and Unknown are disjoint; prefer Core over Adjacent when overlapping
function cleanBuckets(b, roleName = ''){
  const norm = normalizeBuckets(b || {});
  const set = (arr) => new Set((arr || []).map((x) => String(x).toLowerCase()));
  const filter = (arr, removeSet) => (arr || []).filter((x) => !removeSet.has(String(x).toLowerCase()));
  const blacklist = SKILL_LABEL_BLACKLIST;
  const roleRegex = /(developer|engineer|specialist|analyst)\b/i;
  const junkRegex = /(project|portfolio|resume)\b/i;
  const apiRegex = /^api(s)?$/i;
  const roleKey = String(roleName || '').toLowerCase().trim();
  const roleParts = roleKey.split(/\s+/).filter(Boolean);
  // remove blacklisted or role-like/dataset-like entries from all buckets
  const stripBlack = (arr) => (arr || []).filter((x) => {
    const k = String(x).toLowerCase();
    if (blacklist.has(k)) return false;
    if (roleRegex.test(k)) return false;
    if (junkRegex.test(k)) return false;
    if (apiRegex.test(k)) return false;
    // remove items that equal or contain the role name tokens (e.g., "backend developer")
    if (roleKey && (k === roleKey)) return false;
    if (roleParts.length >= 1) {
      // if both 'backend' and 'developer' tokens appear, drop it
      const hasAll = roleParts.every(p => k.includes(p));
      if (hasAll) return false;
    }
    return true;
  });
  let coreKnown = stripBlack(norm.coreKnown);
  let coreUnknown = stripBlack(norm.coreUnknown);
  let adjacentKnown = stripBlack(norm.adjacentKnown);
  let adjacentUnknown = stripBlack(norm.adjacentUnknown);
  // Known vs Unknown disjoint per axis
  const ck = set(coreKnown);
  const ak = set(adjacentKnown);
  coreUnknown = filter(coreUnknown, ck);
  adjacentUnknown = filter(adjacentUnknown, ak);
  // Prefer Core over Adjacent when overlapping across axes
  const ckAll = set(coreKnown.concat(coreUnknown));
  adjacentKnown = filter(adjacentKnown, ckAll);
  adjacentUnknown = filter(adjacentUnknown, ckAll);
  // Deduplicate again
  return normalizeBuckets({ coreKnown, coreUnknown, adjacentKnown, adjacentUnknown });
}

// Minimal logger for dev visibility
function logDev(...args){
  if (process.env.NODE_ENV !== 'production') {
    try { console.log('[recommend]', ...args); } catch {}
  }
}

// Ensure we always have at least 3 careers with non-empty skill buckets
function ensureMinimumCareers(profile, careers){
  const out = Array.isArray(careers) ? [...careers] : [];
  const lower = (s) => String(s||'').trim().toLowerCase();
  const hasName = (name) => out.some(c => lower(c?.name) === lower(name));
  const interestRoles = (Array.isArray(profile?.interests)? profile.interests: []).slice(0,3).filter(Boolean);
  const fallbacks = ['Junior Data Analyst','Business Intelligence Analyst','Data Visualization Specialist','Statistical Data Analyst','Data Engineer'];
  const wanted = [...interestRoles, ...fallbacks];
  for (const name of wanted){
    if (!name) continue;
    if (!hasName(name)){
      const seeded = seedRoleSkills(name);
      out.push({ name, rationale: 'Seeded fallback', skills: { coreKnown: [], adjacentKnown: [], coreUnknown: seeded.coreUnknown, adjacentUnknown: seeded.adjacentUnknown } });
    }
    if (out.length >= 3) break;
  }
  return out;
}

// Seed minimal skills for a role if buckets ended up empty after normalization
function seedRoleSkills(roleName = ''){
  const r = String(roleName || '').toLowerCase();
  if (r.includes('clinical') && r.includes('analyst')) {
    return { coreUnknown: ['SQL Joins & Aggregations','Data Cleaning','Tableau Dashboards','Python Pandas','Basic Statistics'], adjacentUnknown: ['EHR Basics','HIPAA Basics','CDISC/SDTM'] };
  }
  if (r.includes('healthcare informatics') || (r.includes('healthcare') && r.includes('informatic'))) {
    return { coreUnknown: ['EHR Basics','Healthcare Data Standards','HIPAA Basics'], adjacentUnknown: ['HL7/FHIR','Clinical Terminology (ICD/CPT)','Data Governance'] };
  }
  if (r.includes('cloud')) {
    return { coreUnknown: ['Cloud Fundamentals','Linux','Networking Basics','Identity & IAM'], adjacentUnknown: ['Containers','CI/CD'] };
  }
  if (r.includes('devops')) {
    return { coreUnknown: ['CI/CD','Containers','Linux','Scripting Basics'], adjacentUnknown: ['Infrastructure as Code','Monitoring & Logging'] };
  }
  if (r.includes('front')) {
    return { coreUnknown: ['JavaScript','React','HTML','CSS'], adjacentUnknown: ['Accessibility','Responsive Design'] };
  }
  if (r.includes('ui') || r.includes('ux') || r.includes('visual')) {
    return { coreUnknown: ['Wireframing','Prototyping'], adjacentUnknown: ['Visual Hierarchy','Usability Heuristics'] };
  }
  if (r.includes('business intelligence') || r === 'bi analyst') {
    return { coreUnknown: ['Power BI','Tableau Dashboards','Data Modeling'], adjacentUnknown: ['DAX','Data Visualization Best Practices'] };
  }
  if ((r.includes('data') && r.includes('analyst')) || r.includes('junior data analyst')) {
    return { coreUnknown: ['SQL Joins & Aggregations','Data Cleaning','Tableau Dashboards','Python Pandas','Basic Statistics'], adjacentUnknown: ['Power BI','Data Visualization Best Practices'] };
  }
  if (r.includes('data engineer')) {
    return { coreUnknown: ['SQL','ETL Basics','Data Warehousing'], adjacentUnknown: ['Python','Airflow'] };
  }
  return { coreUnknown: ['Problem Solving','Algorithms'], adjacentUnknown: ['Git','Software Development Lifecycle'] };
}

// Build a minimal, safe profile summary when the model doesn't provide one
function synthesizeProfileSummary(profile, topCareerName){
  const age = profile?.age ? `, age ${profile.age}` : '';
  const edu = profile?.education ? ` with ${profile.education}` : '';
  const role = topCareerName || (Array.isArray(profile?.interests) ? profile.interests[0] : '') || 'an entry-level role';
  const strengths = (Array.isArray(profile?.strengths) ? profile.strengths : []).slice(0,2).filter(Boolean).join(', ');
  const strengthsPart = strengths ? `, leveraging strengths in ${strengths}` : '';
  const goals = profile?.goals ? ` Goal: ${String(profile.goals).trim()}` : '';
  const s = `Motivated candidate${age}${edu} pursuing ${role}${strengthsPart}.` + goals;
  return sanitizeProfileSummary(s);
}

// Reconcile buckets: remove overlaps and filter role/interest labels from unknowns
function reconcileBuckets(buckets, roleName = '', interests = []){
  const lower = (s) => String(s || '').trim().toLowerCase();
  const role = lower(roleName);
  const interestSet = new Set((interests || []).map(lower));
  const norm = normalizeBuckets(buckets || {});
  const knownSet = new Set([...(norm.coreKnown || []), ...(norm.adjacentKnown || [])].map(lower));
  const filterUnknown = (arr) => (arr || []).filter((s) => {
    const key = lower(s);
    if (!key) return false;
    if (knownSet.has(key)) return false; // remove any known from unknowns
    if (key === role) return false;      // remove role label from skills
    if (interestSet.has(key)) return false; // remove direct interest labels
    if (SKILL_LABEL_BLACKLIST.has(key)) return false; // remove label-like or dataset echoes
    return true;
  });
  const filterKnown = (arr) => (arr || []).filter((s) => {
    const key = lower(s);
    if (!key) return false;
    if (key === role) return false;
    if (interestSet.has(key)) return false;
    if (SKILL_LABEL_BLACKLIST.has(key)) return false;
    return true;
  });
  return {
    coreKnown: filterKnown(norm.coreKnown),
    adjacentKnown: filterKnown(norm.adjacentKnown),
    coreUnknown: filterUnknown(norm.coreUnknown),
    adjacentUnknown: filterUnknown(norm.adjacentUnknown)
  };
}

// Remove nationality/ethnicity mentions from profile summaries
function sanitizeProfileSummary(summary){
  let s = String(summary || '');
  // Replace phrases like "Indian student" -> "student"
  const demonyms = [
    'Indian','American','Pakistani','Bangladeshi','Sri Lankan','British','Canadian','Australian','Nigerian','German','French','Chinese','Japanese','Korean','Brazilian','Mexican','Spanish','Italian','Russian','Turkish','Egyptian','Saudi','Emirati','Indonesian','Malaysian','Kenyan','Ghanaian','Ethiopian','Nepalese','Thai','Vietnamese','Filipino','Argentinian','Chilean','Colombian','Peruvian','Polish','Dutch','Swedish','Norwegian','Danish','Finnish','Irish','Scottish','Welsh','Swiss','Austrian','Belgian','Portuguese','Greek','Czech','Slovak','Hungarian','Romanian','Bulgarian','Ukrainian','Belarusian','Serbian','Croatian','Bosnian','Slovenian','Albanian','Moroccan','Tunisian','Algerian','South African','New Zealander'
  ];
  const phraseRe = new RegExp(`\\b(?:${demonyms.join('|')})\\s+student\\b`, 'gi');
  s = s.replace(phraseRe, 'student');
  const wordRe = new RegExp(`\\b(?:${demonyms.join('|')})\\b`, 'gi');
  s = s.replace(wordRe, '').replace(/\s{2,}/g,' ').trim();
  return s;
}

// Small dictionary to expand generic skill labels into concrete sub-skills
const GENERIC_EXPANSIONS = {
  'web development': ['dom', 'accessibility', 'responsive design', 'http basics', 'fetch api'],
  'ux design principles': ['wireframing', 'prototyping', 'visual hierarchy', 'usability heuristics'],
  'api integration': ['rest basics', 'http methods', 'json schemas', 'auth & error handling'],
  'agile methodologies': ['scrum basics', 'kanban', 'user stories', 'estimation'],
  'software development lifecycle': ['requirements', 'design', 'implementation', 'testing', 'deployment'],
  'testing basics': ['unit testing', 'integration testing', 'jest basics']
};

function expandGenericUnknowns(buckets){
  const lower = (s) => String(s || '').trim().toLowerCase();
  const known = new Set([...(buckets.coreKnown || []), ...(buckets.adjacentKnown || [])].map(lower));
  const addExpanded = (arr) => {
    const out = [];
    for (const s of arr || []){
      const key = lower(s);
      const expansions = GENERIC_EXPANSIONS[key];
      if (Array.isArray(expansions) && expansions.length){
        for (const ex of expansions){
          const exKey = lower(ex);
          if (!known.has(exKey) && !out.map(lower).includes(exKey)) out.push(ex);
        }
      } else {
        if (!known.has(key) && !out.map(lower).includes(key)) out.push(s);
      }
    }
    return out;
  };
  return {
    ...buckets,
    coreUnknown: addExpanded(buckets.coreUnknown),
    adjacentUnknown: addExpanded(buckets.adjacentUnknown)
  };
}

// Fallback resource keys for topics with sparse links
const RESOURCE_FALLBACKS = {
  'rest basics': ['http methods', 'http basics', 'javascript'],
  'http methods': ['http basics', 'javascript'],
  'json schemas': ['javascript'],
  'auth & error handling': ['javascript', 'node.js'],
  'wireframing': ['prototyping', 'visual hierarchy'],
  'prototyping': ['wireframing', 'visual hierarchy'],
  'usability heuristics': ['ux design principles', 'design'],
  'responsive design': ['css', 'html'],
  'dom': ['javascript', 'html'],
  'accessibility': ['html', 'css']
};

function getLinksWithFallback(map, key){
  // Build a case-insensitive view of the map keys
  const lowerMap = new Map(Object.entries(map || {}).map(([k, v]) => [String(k).toLowerCase(), v]));
  const tryKey = (k) => {
    const raw = map[k];
    if (raw) return raw;
    const lk = String(k || '').toLowerCase();
    return lowerMap.get(lk) || [];
  };
  let links = tryKey(key);
  if (Array.isArray(links) && links.length) return links;
  const fallbacks = RESOURCE_FALLBACKS[String(key||'').toLowerCase()] || [];
  for (const fb of fallbacks){
    links = tryKey(fb);
    if (Array.isArray(links) && links.length) return links;
  }
  // last resort: try role/generic
  links = tryKey('JavaScript');
  return Array.isArray(links) ? links : [];
}

// Progress migrator: preserve existing done states where possible when duration changes
function migrateProgressForPlan(userId, newPlan){
  try {
    const rows = db.prepare('SELECT * FROM progress WHERE user_id = ?').all(userId);
    const prevByWeekKindIdx = new Map();
    for (const r of rows){
      prevByWeekKindIdx.set(`${r.week}|${r.kind}|${r.item_index}`, r);
    }
    // Delete weeks beyond new plan length
    const newLen = Array.isArray(newPlan) ? newPlan.length : 0;
    db.prepare('DELETE FROM progress WHERE user_id = ? AND week > ?').run(userId, newLen);
    // Rebuild each week's rows, preserving done by position when possible
    for (let i = 0; i < newLen; i++){
      const w = i + 1;
      const week = newPlan[i] || { milestones: [], tasks: [] };
      const milestones = Array.isArray(week.milestones) ? week.milestones : [];
      const tasks = Array.isArray(week.tasks) ? week.tasks : [];
      // Clear existing rows for this week to avoid duplicates
      db.prepare('DELETE FROM progress WHERE user_id = ? AND week = ?').run(userId, w);
      // Insert milestones preserving done
      milestones.forEach((m, idx) => {
        const prev = prevByWeekKindIdx.get(`${w}|milestone|${idx}`);
        db.prepare('INSERT INTO progress (user_id, week, kind, item_index, text, done) VALUES (?, ?, ?, ?, ?, ?)')
          .run(userId, w, 'milestone', idx, String(m), prev ? prev.done : 0);
      });
      // Insert tasks preserving done
      tasks.forEach((t, idx) => {
        const prev = prevByWeekKindIdx.get(`${w}|task|${idx}`);
        db.prepare('INSERT INTO progress (user_id, week, kind, item_index, text, done) VALUES (?, ?, ?, ?, ?, ?)')
          .run(userId, w, 'task', idx, String(t), prev ? prev.done : 0);
      });
    }
  } catch (e) {
    // fallback: if migration fails, do nothing; existing code will still function
  }
}

export async function recommend(req, res) {
  try {
    const profile = req.body;
    const strictModel = !!req.body?.strictModel;
    let ai = await generateRecommendations(profile, { model: req.body?.model, provider: req.body?.provider, openaiApiKey: req.body?.openaiApiKey, anthropicApiKey: req.body?.anthropicApiKey, vertexApiKey: req.body?.vertexApiKey, ollamaUrl: req.body?.ollamaUrl });
    logDev('model response received');

    // Determine desired plan duration (weeks)
    const inferWeeksFromGoals = (g) => {
      const s = String(g || '').toLowerCase();
      const m = s.match(/(\d{1,2})\s*-?\s*week/);
      return m ? Number(m[1]) : undefined;
    };
    const desiredWeeksRaw = req.body?.durationWeeks || inferWeeksFromGoals(profile?.goals) || 8;
    const desiredWeeks = Math.max(1, Math.min(52, Number(desiredWeeksRaw) || 8));
    // Provenance meta for non-stream response
    let meta = { source: 'model', desiredWeeks, fallbacks: { parseFailed: false, careersSeeded: false, weeklySkillsSeeded: false, resourcesFallbackUsed: false } };

    // Normalize learningPlan to desiredWeeks
    const normalizePlan = (plan) => {
      const out = [];
      const src = Array.isArray(plan) ? plan : [];
      for (let i = 0; i < desiredWeeks; i++) {
        const item = src[i] || {};
        const weekNumber = typeof item.week === 'number' && !Number.isNaN(item.week) ? item.week : (i + 1);
        const milestones = Array.isArray(item.milestones)
          ? item.milestones
          : (typeof item.milestones === 'string' && item.milestones.trim().length ? [item.milestones] : []);
        const tasks = Array.isArray(item.tasks)
          ? item.tasks
          : (typeof item.tasks === 'string' && item.tasks.trim().length ? [item.tasks] : []);
        out.push({ week: weekNumber, milestones, tasks });
      }
      return out;
    };
    ai.learningPlan = normalizePlan(ai?.learningPlan);

    // Heuristic enrichment: ensure careers have skill buckets and not all empty
    const ensureArray = (v) => Array.isArray(v) ? v : (typeof v === 'string' && v.trim() ? [v] : []);
    const dedup = (arr) => Array.from(new Set((arr || []).map(s => String(s).trim()).filter(Boolean)));
    const interestSeeds = ensureArray(profile?.interests);
    const strengthSeeds = ensureArray(profile?.strengths);
    const biasSkillS = typeof profile?.biasSkill === 'string' ? profile.biasSkill : (Array.isArray(profile?.biasSkills) ? profile.biasSkills[0] : '');
    const biasCareerS = typeof profile?.biasCareer === 'string' ? profile.biasCareer : '';
    const expSeeds = ensureArray(profile?.experience);
    const biasSkill = typeof profile?.biasSkill === 'string' ? profile.biasSkill : '';
    const biasCareer = typeof profile?.biasCareer === 'string' ? profile.biasCareer : '';
    const resPath = path.resolve(process.cwd(), 'backend/src/services/ai/resources.json');
    const resourceMap = fs.existsSync(resPath) ? JSON.parse(fs.readFileSync(resPath, 'utf-8')) : {};
    const getLinks = (skill) => {
      const links = getLinksWithFallback(resourceMap, skill);
      const arr = Array.isArray(links) ? links.slice(0, 2) : [];
      return arr.filter((u) => typeof u === 'string' && isAllowedUrl(u));
    };
    // If careers missing or empty, synthesize one from interests/bias with seeded buckets (non-strict only)
    if ((!Array.isArray(ai.careers) || ai.careers.length === 0) && !strictModel) {
      const primary = biasCareer || interestSeeds[0] || 'Entry-level Engineer';
      const foundations = ['problem solving','git','linux basics','algorithms','data structures'];
      // Classify self-reported skills to populate Known from user input
      const profSkills0 = Array.isArray(profile?.skills) ? profile.skills : [];
      const selfCore0 = dedup(profSkills0.filter(s => (s?.level === 'intermediate' || s?.level === 'advanced') && s?.name).map(s => s.name));
      const selfAdj0 = dedup(profSkills0.filter(s => s?.level === 'beginner' && s?.name).map(s => s.name));
      ai.careers = [{
        name: primary,
        rationale: 'Seeded from profile inputs',
        skills: {
          coreKnown: dedup([...(expSeeds || []).slice(0,3), ...interestSeeds.slice(0,2), ...selfCore0]),
          coreUnknown: dedup([...interestSeeds.slice(0,4), ...foundations.slice(0,3)]),
          adjacentKnown: dedup([...strengthSeeds.slice(0,3), ...selfAdj0]),
          adjacentUnknown: dedup(strengthSeeds.slice(0,3))
        }
      }];
      logDev('seeded default career');
      meta.source = 'fallback'; meta.fallbacks.careersSeeded = true;
    }
    
    if (Array.isArray(ai.careers)) {
      ai.careers = ai.careers.map(c => {
        const skills = c?.skills || {};
        const coreKnown = dedup(skills.coreKnown);
        const coreUnknown = dedup(skills.coreUnknown);
        const adjacentKnown = dedup(skills.adjacentKnown);
        const adjacentUnknown = dedup(skills.adjacentUnknown);
        // incorporate self-reported skills with levels into known buckets
        const profSkills = Array.isArray(profile?.skills) ? profile.skills : [];
        const selfCore = dedup(profSkills.filter(s => (s?.level === 'intermediate' || s?.level === 'advanced') && s?.name).map(s => s.name));
        const selfAdj = dedup(profSkills.filter(s => s?.level === 'beginner' && s?.name).map(s => s.name));
        // if everything is empty, seed unknowns from interests and common foundations
        const allEmpty = !coreKnown.length && !coreUnknown.length && !adjacentKnown.length && !adjacentUnknown.length;
        if (allEmpty) {
          const foundations = ['problem solving','git','linux basics','algorithms','data structures'];
          if (!strictModel) {
            return {
              ...c,
              skills: {
                coreKnown: dedup([...(expSeeds || []).slice(0,3), ...interestSeeds.slice(0,2), ...selfCore]),
                coreUnknown: dedup([...interestSeeds.slice(0,4), ...foundations.slice(0,3)]),
                adjacentKnown: dedup([...strengthSeeds.slice(0,3), ...selfAdj]),
                adjacentUnknown: dedup(strengthSeeds.slice(0,3))
              }
            };
          }
          // strict mode: keep empty; will be visible as model output
          return { ...c, skills: { coreKnown: [], coreUnknown: [], adjacentKnown: [], adjacentUnknown: [] } };
        }
        // If strictModel, keep model-provided Known as-is (no inference). Otherwise, infer when empty.
        const ck = (strictModel || coreKnown.length) ? coreKnown : dedup([...(expSeeds || []).slice(0,3), ...interestSeeds.slice(0,2), ...selfCore]);
        const ak = (strictModel || adjacentKnown.length) ? adjacentKnown : dedup([...strengthSeeds.slice(0,3), ...selfAdj]);
        // Normalize and reconcile overlaps; filter role/interest labels from unknowns
        const roleName = c?.name || biasCareer || '';
        let normalized = reconcileBuckets({ coreKnown: ck, coreUnknown, adjacentKnown: ak, adjacentUnknown }, roleName, interestSeeds);
        normalized = cleanBuckets(normalized, roleName);
        // Deterministic top-up for sparse unknowns using foundations and interests
        const foundations = ['software development lifecycle','testing basics','algorithms','data structures','git','problem solving'];
        const addFrom = (arr, excludeSet, current) => {
          const out = [...current];
          for (const s of arr) {
            const key = String(s).trim();
            if (!key) continue;
            if (excludeSet.has(key) || out.includes(key)) continue;
            out.push(key);
            if (out.length >= 3) break; // cap reasonable top-up
          }
          return out;
        };
        const kCore = new Set((normalized.coreKnown || []).map(String));
        const kAdj = new Set((normalized.adjacentKnown || []).map(String));
        const uCore = (normalized.coreUnknown || []).map(String);
        const uAdj = (normalized.adjacentUnknown || []).map(String);
        const excl = new Set([...kCore, ...kAdj, ...uCore, ...uAdj]);
        let uCoreFilled = uCore;
        let uAdjFilled = uAdj;
        if (!strictModel){
          uCoreFilled = uCore.length >= 2 ? uCore : addFrom([...interestSeeds, ...foundations], excl, uCore);
          uAdjFilled = uAdj.length >= 2 ? uAdj : addFrom([...strengthSeeds, ...foundations], excl, uAdj);
        }
        normalized = reconcileBuckets({ coreKnown: Array.from(kCore), coreUnknown: uCoreFilled, adjacentKnown: Array.from(kAdj), adjacentUnknown: uAdjFilled }, c?.name || biasCareer || '', interestSeeds);
        if (!strictModel){
          // Top-up if still sparse
          normalized = topUpUnknowns(normalized, c?.name || biasCareer || '');
        }
        // Expand generic unknowns into concrete sub-skills
        if (!strictModel) normalized = expandGenericUnknowns(normalized);
        normalized = cleanBuckets(normalized, roleName);
        return { ...c, skills: normalized };
      });
      // Final guard: ensure each career has at least some skills
      ai.careers = ai.careers.map(c => {
        const roleName = c?.name || '';
        const sk = c?.skills || { coreKnown: [], coreUnknown: [], adjacentKnown: [], adjacentUnknown: [] };
        const allEmpty = !(sk.coreKnown?.length) && !(sk.coreUnknown?.length) && !(sk.adjacentKnown?.length) && !(sk.adjacentUnknown?.length);
        if (allEmpty && !strictModel) {
          const seeded = seedRoleSkills(roleName);
          return { ...c, skills: { coreKnown: [], adjacentKnown: [], coreUnknown: seeded.coreUnknown, adjacentUnknown: seeded.adjacentUnknown } };
        }
        return { ...c, skills: cleanBuckets(c.skills, roleName) };
      });
      // Career ranking by fit and gaps
      try {
        const strengthsLower = (Array.isArray(strengthSeeds)? strengthSeeds: []).map(s=>String(s).toLowerCase());
        const selfSkillNames = Array.isArray(profile?.skills) ? profile.skills.map(s=>String(s?.name||'').toLowerCase()) : [];
        ai.careers = ai.careers.map(c => {
          const buckets = c?.skills || {};
          const core = (buckets.coreKnown || []).concat(buckets.coreUnknown || []).map(s=>String(s).toLowerCase());
          const adj = (buckets.adjacentKnown || []).concat(buckets.adjacentUnknown || []).map(s=>String(s).toLowerCase());
          const overlapCore = core.filter(s => strengthsLower.includes(s) || selfSkillNames.includes(s)).length;
          const overlapAdj = adj.filter(s => strengthsLower.includes(s) || selfSkillNames.includes(s)).length;
          const profileFit = (2 * overlapCore) + (1 * overlapAdj);
          // Gap scoring: weight unknowns
          const coreUnknownCount = (buckets.coreUnknown || []).length;
          const adjUnknownCount = (buckets.adjacentUnknown || []).length;
          const gapScore = (3 * coreUnknownCount) + (2 * adjUnknownCount);
          const rankScore = (0.6 * profileFit) - (0.4 * gapScore);
          return { ...c, profileFit, gapScore, rankScore };
        }).sort((a,b)=> (b.rankScore||0) - (a.rankScore||0));
        // Ensure minimum of 3 careers and re-rank if we added any
        const before = ai.careers.length;
        ai.careers = ensureMinimumCareers(profile, ai.careers);
        // Clean buckets for any newly added seeded entries
        ai.careers = ai.careers.map(c => ({ ...c, skills: cleanBuckets(c.skills, c?.name || '') }));
        if (ai.careers.length !== before){
          ai.careers = ai.careers.map(c => {
            const buckets = c?.skills || {};
            const coreUnknownCount = (buckets.coreUnknown || []).length;
            const adjUnknownCount = (buckets.adjacentUnknown || []).length;
            const gapScore = (3 * coreUnknownCount) + (2 * adjUnknownCount);
            // With seeded careers we may not know profileFit; set to 0
            const profileFit = c.profileFit || 0;
            const rankScore = (0.6 * profileFit) - (0.4 * gapScore);
            return { ...c, profileFit, gapScore, rankScore };
          }).sort((a,b)=> (b.rankScore||0) - (a.rankScore||0));
        }
        // If the user prioritized a career, ensure it appears first
        ai.careers = reorderByPriority(biasCareer, ai.careers);
        // Ensure minimum of 3 careers overall
        ai.careers = ensureMinimumCareers(profile, ai.careers);
        // If the user prioritized a career, ensure it appears first
        ai.careers = reorderByPriority(biasCareer, ai.careers);
        // Ensure minimum of 3 careers overall (unless strict model)
        const beforeLen = ai.careers.length;
        if (!strictModel) {
          ai.careers = ensureMinimumCareers(profile, ai.careers);
          // Clean again after any additions
          ai.careers = ai.careers.map(c => ({ ...c, skills: cleanBuckets(c.skills, c?.name || '') }));
          if (ai.careers.length > beforeLen) { meta.source = 'fallback'; meta.fallbacks.careersSeeded = true; }
          ai.careers = reorderByPriority(biasCareer, ai.careers);
        }
        logDev('final careers count', ai.careers.length);
      } catch {}
    }

    // Heuristic enrichment: ensure each week has actionable items (>=2 milestones, >=3 tasks)
    const role = (biasCareer || ai?.careers?.[0]?.name || 'Entry-level Engineer');
    const pace = Number(profile?.pace) === 3 || Number(profile?.pace) === 5 || Number(profile?.pace) === 7 ? Number(profile?.pace) : 5;
    const taskCap = pace === 3 ? 4 : pace === 5 ? 5 : 7; // sensible caps by pace
    const milestoneCap = Math.min(4, Math.max(2, Math.round(taskCap/2)));
    // Choose per-week target skills from top career's unknowns (expanded)
    const topCareerSkills = (ai?.careers?.[0]?.skills) || { coreUnknown: [], adjacentUnknown: [] };
    let perWeekSkills = [...(topCareerSkills.coreUnknown||[]), ...(topCareerSkills.adjacentUnknown||[])];
    if (perWeekSkills.length === 0) {
      const roleLower = String(ai?.careers?.[0]?.name || role || '').toLowerCase();
      if (roleLower.includes('front')) {
        perWeekSkills = ['javascript','react','html','css','accessibility','responsive design'];
      } else if (roleLower.includes('ui') || roleLower.includes('ux')) {
        perWeekSkills = ['wireframing','prototyping','visual hierarchy','usability heuristics'];
      } else if (roleLower.includes('data') && roleLower.includes('analyst')) {
        perWeekSkills = ['sql','excel','tableau','python','statistics'];
      } else {
        perWeekSkills = ['problem solving','git','algorithms','data structures'];
      }
    }
    const totalWeeksPlan = ai.learningPlan?.length || desiredWeeks;
    ai.learningPlan = ai.learningPlan.map((w, i) => {
      const milestones = ensureArray(w?.milestones);
      const tasks = ensureArray(w?.tasks);
      const needMilestones = milestones.length < 2;
      const needTasks = tasks.length < 3;
      const targetSkill = perWeekSkills[i] || perWeekSkills[i % Math.max(1, perWeekSkills.length)] || (biasSkill || interestSeeds[0] || role);
      const topic = targetSkill;
      const topStrength = strengthSeeds[0];
      // Phase-based milestone templates: core → adjacent → integration → capstone
      const corePhaseEnd = Math.max(1, Math.floor(totalWeeksPlan * 0.5));
      const adjPhaseEnd = Math.max(corePhaseEnd + 1, Math.floor(totalWeeksPlan * 0.75));
      let phasedMilestones = [];
      if (i < corePhaseEnd) {
        phasedMilestones = [
          `Understand key concepts of ${topic}`,
          `Implement a mini feature using ${topic}`
        ];
      } else if (i < adjPhaseEnd) {
        phasedMilestones = [
          `Apply ${topic} to support core skills`,
          `Build a small utility or refactor using ${topic}`
        ];
      } else if (i === totalWeeksPlan - 2 && totalWeeksPlan >= 3) {
        const coreA = perWeekSkills[0] || topic;
        const coreB = perWeekSkills[1] || topic;
        phasedMilestones = [
          `Integrate ${coreA} + ${coreB} in a cohesive mini-project`,
          `Prepare a checklist for gaps to polish next week`
        ];
      } else if (i === totalWeeksPlan - 1) {
        phasedMilestones = [
          `Capstone: build and polish a project showcasing ${perWeekSkills.slice(0,3).join(', ') || topic}`,
          `Publish project (README, deployment) and reflect`
        ];
      } else {
        phasedMilestones = [
          `Master fundamentals for ${topic}`,
          `Build a mini project applying ${topic}`
        ];
      }
      const fillerMilestones = needMilestones ? dedup(phasedMilestones.concat([`Review concepts weekly and reflect`])).slice(0, 3) : [];
      const fillerTasks = needTasks ? dedup([
        `Study 45–60 mins (theory)`,
        `Practice 45–60 mins (hands-on)`,
        `Document learnings (notes repo)`,
        `Watch 1 high-quality tutorial and reproduce`,
        `Do 2–3 practice problems on the topic`
      ]).slice(0, 4) : [];
      // Inject a strength-leveraging task, if available
      const strengthTask = topStrength ? [`Leverage your ${topStrength} to accelerate this week's ${topic}: teach/explain, build a demo, or create a study guide.`] : [];
      // Attach resource links to the first 1–2 tasks for the weekly topic
      const links = getLinks(topic);
      const withLinks = (arr) => {
        const out = [...arr];
        if (links[0]) out[0] = `${out[0]} — ${links[0]}`;
        if (links[1] && out[1]) out[1] = `${out[1]} — ${links[1]}`;
        return out;
      };
      const mOut = (milestones.concat(fillerMilestones)).slice(0, milestoneCap);
      const tOut = withLinks((strengthTask.concat(tasks).concat(fillerTasks)).slice(0, taskCap));
      return { week: Number(w?.week) || (i+1), milestones: mOut, tasks: tOut };
    });
    // Interview prep enrichment: target top unknowns and reference plan projects
    try {
      const topCareerName = ai?.careers?.[0]?.name || role;
      const topCoreUnknowns = (ai?.careers?.[0]?.skills?.coreUnknown || []).slice(0, 3);
      const projectWeek = Math.max(1, (ai.learningPlan?.length || 1) - 1);
      const projectHint = ai.learningPlan?.[projectWeek-1]?.milestones?.[0] || `Integration project using ${perWeekSkills.slice(0,2).join(' + ')}`;
      const baseQ = [
        `Explain how you would learn ${topCoreUnknowns[0] || 'a new core skill'} and apply it in a ${topCareerName} role.`,
        `Walk through how ${topCoreUnknowns[1] || 'an adjacent skill'} supports core tasks for a ${topCareerName}.`,
        `Debugging scenario: given a failing feature related to ${topCoreUnknowns[2] || 'a core concept'}, how do you isolate and fix it?`,
        `Project review: describe trade-offs you made in your weekly project (week ${projectWeek}).`,
        `Communication: how would you explain ${topCoreUnknowns[0] || 'a complex topic'} to a beginner?`
      ];
      const baseSTAR = [
        `Situation: I set a goal to learn ${topCoreUnknowns[0] || 'a key skill'} while building ${projectHint}. Task: deliver a working feature by week ${projectWeek}. Action: planned study + practice tasks; leveraged my ${strengthSeeds[0] || 'strength'} to accelerate. Result: shipped a working demo and documented learnings.`,
        `Situation: On ${projectHint}, I faced a blocker related to ${topCoreUnknowns[1] || 'a concept'}. Task: unblock without derailing the timeline. Action: reproduced issue, searched docs, tested a minimal fix, wrote tests. Result: resolved the blocker and improved reliability.`
      ];
      ai.interviewPrep = ai.interviewPrep || { questions: [], starTemplates: [] };
      if (!Array.isArray(ai.interviewPrep.questions) || ai.interviewPrep.questions.length < 5) {
        ai.interviewPrep.questions = baseQ;
      }
      if (!Array.isArray(ai.interviewPrep.starTemplates) || ai.interviewPrep.starTemplates.length < 2) {
        ai.interviewPrep.starTemplates = baseSTAR;
      }
    } catch {}
    // Validate & score (with optional repair)
    let parsed = AIResponse.safeParse(ai);
    let issues = parsed.success ? [] : (parsed.error?.errors?.map(e=>e.message) || []);
    const cons = checkCareerConstraints(parsed.success ? parsed.data : ai, profile);
    issues = issues.concat(cons.ok ? [] : cons.issues);
    let repairMeta = { applied: false, issues };
    if (issues.length){
      const { ai: fixed, repaired } = await attemptRepairWithModel(profile, { model: req.body?.model, provider: req.body?.provider }, ai, issues);
      if (repaired){
        ai = fixed;
        parsed = AIResponse.safeParse(ai);
        const cons2 = checkCareerConstraints(parsed.success ? parsed.data : ai, profile);
        repairMeta = { applied: true, issues: cons2.ok ? [] : cons2.issues };
      }
    }
    const quality = evaluateQuality(parsed.success ? parsed.data : ai, desiredWeeks);
    ai.meta = { validated: parsed.success, issues: repairMeta.issues, quality, repair: repairMeta };

    // Optionally store last recommendation
    const userId = profile.id || null;
    if (userId) {
      // Save new recommendation
      db.prepare('INSERT INTO recommendations (user_id, result_json) VALUES (?, ?)')
        .run(userId, JSON.stringify(ai));
      // Migrate progress to preserve existing done states across duration changes
      migrateProgressForPlan(Number(userId), ai.learningPlan);
    }

    // Final sanitation pass: ensure buckets are clean and disjoint per career
    if (Array.isArray(ai?.careers)) {
      ai.careers = ai.careers.map((c)=> {
        const cleaned = cleanBuckets(c?.skills, c?.name || '');
        return {
          ...c,
          skills: {
            coreKnown: stripLabelLike(cleaned.coreKnown, { bucket: 'known' }),
            coreUnknown: stripLabelLike(cleaned.coreUnknown, { bucket: 'unknown' }),
            adjacentKnown: stripLabelLike(cleaned.adjacentKnown, { bucket: 'known' }),
            adjacentUnknown: stripLabelLike(cleaned.adjacentUnknown, { bucket: 'unknown' })
          }
        };
      });
      // Diversity filter: remove near-duplicate careers by skill overlap while staying model-first
      ai.careers = dedupeSimilarCareers(ai.careers, CAREER_DIVERSITY_JACCARD);
      // Sanitize seeded rationale labels if any leaked through
      ai.careers = ai.careers.map(c => ({ ...c, rationale: (typeof c.rationale === 'string' && /seeded\s+fallback/i.test(c.rationale)) ? '' : c.rationale }));
      // In strict model mode, drop careers that have no real Unknowns after cleaning
      if (strictModel) {
        ai.careers = ai.careers.filter(c => {
          const sk = c?.skills || {};
          const cu = Array.isArray(sk.coreUnknown) ? sk.coreUnknown : [];
          const au = Array.isArray(sk.adjacentUnknown) ? sk.adjacentUnknown : [];
          return (cu.length + au.length) > 0;
        });
      }
    }
    // Ensure learningPlan is at least present; if empty, create minimal skeleton
    if (!Array.isArray(ai.learningPlan) || ai.learningPlan.length === 0) {
      const planLen = desiredWeeks;
      ai.learningPlan = Array.from({ length: planLen }, (_, i) => ({ week: i+1, milestones: [], tasks: [] }));
    }
    // Attach provenance meta
    ai.meta = ai.meta || {};
    ai.meta.repair = repairMetaS;
    ai.meta.diversity = { jaccardThreshold: CAREER_DIVERSITY_JACCARD };
    write({ stage: 'done', pct: 100, message: 'Done', data: ai });
  } catch (err) {
    console.error('Recommend error', err);
    res.status(500).json({ error: 'Failed to generate recommendations', details: err?.message });
  }
}
// Stream progress (NDJSON): each line is a JSON object with { stage, pct?, message?, data? }
export async function recommendStream(req, res) {
  try {
    const profile = req.body || {};
    const model = req.body?.model || OLLAMA_MODEL;
    const provider = (req.body?.provider || process.env.AI_PROVIDER || 'ollama').toLowerCase();
    const strictModel = !!req.body?.strictModel;
    const prompt = buildPrompt(profile);

    res.setHeader('Content-Type', 'application/x-ndjson');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const write = (obj) => res.write(JSON.stringify(obj) + '\n');

    write({ stage: 'start', message: 'Starting generation' });
    write({ stage: 'contact', message: `Contacting ${provider} model ${model}` });

    let acc = '';
    let ai;
    let parseFailed = false;
    if (provider === 'ollama') {
      try {
        // Call Ollama with streaming enabled
        const body = { model, prompt, stream: true, options: { temperature: 0.3 } };
        const { data } = await axios.post(`${OLLAMA_URL}/api/generate`, body, { responseType: 'stream', timeout: OLLAMA_TIMEOUT_MS });
        let tokens = 0;
        await new Promise((resolve, reject) => {
          data.on('data', (chunk) => {
            try {
              const lines = chunk.toString().split('\n').filter(Boolean);
              for (const line of lines) {
                const obj = JSON.parse(line);
                if (obj.response) {
                  tokens += 1;
                  acc += obj.response;
                  write({ stage: 'generating', pct: Math.min(95, 10 + Math.floor(tokens / 10)), message: 'Generating response' });
                }
                if (obj.done) resolve();
              }
            } catch {}
          });
          data.on('end', resolve);
          data.on('error', reject);
        });
      } catch (e) {
        write({ stage: 'retry', message: `Streaming failed (${e?.message || 'error'}). Falling back to non-stream.` });
        try {
          ai = await generateRecommendations(profile, { model, provider, openaiApiKey: req.body?.openaiApiKey, anthropicApiKey: req.body?.anthropicApiKey, vertexApiKey: req.body?.vertexApiKey, ollamaUrl: req.body?.ollamaUrl });
          acc = JSON.stringify(ai);
        } catch (e2) {
          write({ stage: 'error', message: `Provider error: ${e2?.message || 'unknown error'}` });
          return res.end();
        }
      }
    } else {
      // Non-Ollama providers: call unified non-stream with a retry
      write({ stage: 'generating', pct: 25, message: 'Generating (non-stream provider)' });
      try {
        ai = await generateRecommendations(profile, { model, provider, openaiApiKey: req.body?.openaiApiKey, anthropicApiKey: req.body?.anthropicApiKey, vertexApiKey: req.body?.vertexApiKey, ollamaUrl: req.body?.ollamaUrl });
      } catch (e) {
        write({ stage: 'retry', message: `Provider error (${e?.message || 'error'}). Retrying once...` });
        try {
          ai = await generateRecommendations(profile, { model, provider, openaiApiKey: req.body?.openaiApiKey, anthropicApiKey: req.body?.anthropicApiKey, vertexApiKey: req.body?.vertexApiKey, ollamaUrl: req.body?.ollamaUrl });
        } catch (e2) {
          write({ stage: 'error', message: `Provider error: ${e2?.message || 'unknown error'}` });
          return res.end();
        }
      }
      acc = JSON.stringify(ai);
    }

    write({ stage: 'parsing', message: 'Parsing AI output' });
    // Extract JSON
    let text = acc;
    // Strip code fences if present
    text = text.replace(/```json|```/g, '');
    const jsonStart = text.indexOf('{');
    const jsonEnd = text.lastIndexOf('}');
    if (jsonStart >= 0 && jsonEnd > jsonStart) text = text.slice(jsonStart, jsonEnd + 1);

    if (provider === 'ollama') {
      try {
        ai = JSON.parse(text);
      } catch {
        parseFailed = true;
        // One more attempt: call unified non-stream path to recover
        try {
          write({ stage: 'retry', message: 'Parse failed. Retrying with non-stream call.' });
          ai = await generateRecommendations(profile, { model, provider, openaiApiKey: req.body?.openaiApiKey, anthropicApiKey: req.body?.anthropicApiKey, ollamaUrl: req.body?.ollamaUrl });
          parseFailed = false;
        } catch {
          ai = { profileSummary: 'Unable to parse AI response. Please try again.', careers: [], learningPlan: [], interviewPrep: { questions: [], starTemplates: [] }, raw: acc };
        }
      }
    }
    logDev('stream parseFailed=', parseFailed);

    // Determine desired plan duration (weeks)
    const inferWeeksFromGoals = (g) => {
      const s = String(g || '').toLowerCase();
      const m = s.match(/(\d{1,2})\s*-?\s*week/);
      return m ? Number(m[1]) : undefined;
    };
    const desiredWeeksRaw = req.body?.durationWeeks || inferWeeksFromGoals(profile?.goals) || 8;
    const desiredWeeks = Math.max(1, Math.min(52, Number(desiredWeeksRaw) || 8));

    // Normalize plan to desiredWeeks
    const normalizePlan = (plan) => {
      const out = [];
      const src = Array.isArray(plan) ? plan : [];
      for (let i = 0; i < desiredWeeks; i++) {
        const item = src[i] || {};
        const weekNumber = typeof item.week === 'number' && !Number.isNaN(item.week) ? item.week : (i + 1);
        const milestones = Array.isArray(item.milestones) ? item.milestones : (typeof item.milestones === 'string' && item.milestones.trim().length ? [item.milestones] : []);
        const tasks = Array.isArray(item.tasks) ? item.tasks : (typeof item.tasks === 'string' && item.tasks.trim().length ? [item.tasks] : []);
        out.push({ week: weekNumber, milestones, tasks });
      }
      return out;
    };
    ai.learningPlan = normalizePlan(ai?.learningPlan);

    // Enrichment (same as non-stream): careers skills + actionable plan fallbacks
    const ensureArray = (v) => Array.isArray(v) ? v : (typeof v === 'string' && v.trim() ? [v] : []);
    const dedup = (arr) => Array.from(new Set((arr || []).map(s => String(s).trim()).filter(Boolean)));
    const interestSeeds = ensureArray(profile?.interests);
    const strengthSeeds = ensureArray(profile?.strengths);
    const biasSkillS = typeof profile?.biasSkill === 'string' ? profile.biasSkill : (Array.isArray(profile?.biasSkills) ? profile.biasSkills[0] : '');
    const biasCareerS = typeof profile?.biasCareer === 'string' ? profile.biasCareer : '';
    const resPathS = path.resolve(process.cwd(), 'backend/src/services/ai/resources.json');
    const resourceMapS = fs.existsSync(resPathS) ? JSON.parse(fs.readFileSync(resPathS, 'utf-8')) : {};
    const getLinksS = (skill) => {
      const links = getLinksWithFallback(resourceMapS, skill);
      const arr = Array.isArray(links) ? links.slice(0, 2) : [];
      return arr.filter((u) => typeof u === 'string' && isAllowedUrl(u));
    };
    if (Array.isArray(ai.careers)) {
      ai.careers = ai.careers.map(c => {
        const skills = c?.skills || {};
        const coreKnown = dedup(skills.coreKnown);
        const coreUnknown = dedup(skills.coreUnknown);
        const adjacentKnown = dedup(skills.adjacentKnown);
        const adjacentUnknown = dedup(skills.adjacentUnknown);
        const profSkillsS = Array.isArray(profile?.skills) ? profile.skills : [];
        const selfCoreS = dedup(profSkillsS.filter(s => (s?.level === 'intermediate' || s?.level === 'advanced') && s?.name).map(s => s.name));
        const selfAdjS = dedup(profSkillsS.filter(s => s?.level === 'beginner' && s?.name).map(s => s.name));
        const allEmpty = !coreKnown.length && !coreUnknown.length && !adjacentKnown.length && !adjacentUnknown.length;
        if (allEmpty) {
          const foundations = ['problem solving','git','linux basics','algorithms','data structures'];
          if (!strictModel) {
            return {
              ...c,
              skills: {
                coreKnown: dedup([...(interestSeeds || []).slice(0,2), ...(profile?.experience || []).slice(0,3), ...selfCoreS]),
                coreUnknown: dedup([...interestSeeds.slice(0,4), ...foundations.slice(0,3)]),
                adjacentKnown: dedup([...strengthSeeds.slice(0,3), ...selfAdjS]),
                adjacentUnknown: dedup(strengthSeeds.slice(0,3))
              }
            };
          }
          // strict model: keep empty buckets
          return { ...c, skills: { coreKnown: [], coreUnknown: [], adjacentKnown: [], adjacentUnknown: [] } };
        }
        const ck = (strictModel || coreKnown.length) ? coreKnown : dedup([...(interestSeeds || []).slice(0,2), ...(profile?.experience || []).slice(0,3), ...selfCoreS]);
        const ak = (strictModel || adjacentKnown.length) ? adjacentKnown : dedup([...strengthSeeds.slice(0,3), ...selfAdjS]);
        const roleNameS = c?.name || biasCareerS || '';
        let normalized = reconcileBuckets({ coreKnown: ck, coreUnknown, adjacentKnown: ak, adjacentUnknown }, roleNameS, interestSeeds);
        if (!strictModel) {
          // Top-up if still sparse
          normalized = topUpUnknowns(normalized, roleNameS);
          normalized = expandGenericUnknowns(normalized);
        }
        normalized = cleanBuckets(normalized, roleNameS);
        return { ...c, skills: normalized };
      });
      // Final guard (stream): ensure each career has at least some skills
      ai.careers = ai.careers.map(c => {
        const roleName = c?.name || '';
        const sk = c?.skills || { coreKnown: [], coreUnknown: [], adjacentKnown: [], adjacentUnknown: [] };
        const allEmpty = !(sk.coreKnown?.length) && !(sk.coreUnknown?.length) && !(sk.adjacentKnown?.length) && !(sk.adjacentUnknown?.length);
        if (allEmpty && !strictModel) {
          const seeded = seedRoleSkills(roleName);
          return { ...c, skills: { coreKnown: [], adjacentKnown: [], coreUnknown: seeded.coreUnknown, adjacentUnknown: seeded.adjacentUnknown } };
        }
        return { ...c, skills: cleanBuckets(c.skills, roleName) };
      });
      // Ensure minimum of 3 careers in stream as well (unless strict model)
      if (!strictModel) ai.careers = ensureMinimumCareers(profile, ai.careers);
      // If the user prioritized a career, ensure it appears first (stream)
      ai.careers = reorderByPriority(biasCareerS, ai.careers);
      // Final sanitation in stream path too
      ai.careers = ai.careers.map((c)=> ({ ...c, skills: cleanBuckets(c.skills, c.name || '') }));
      logDev('stream final careers count', ai.careers.length);
    }

    // Stream: validate and optionally repair, then emit final data
    let parsedS = AIResponse.safeParse(ai);
    let issuesS = parsedS.success ? [] : (parsedS.error?.errors?.map(e=>e.message) || []);
    const consS = checkCareerConstraints(parsedS.success ? parsedS.data : ai, profile);
    issuesS = issuesS.concat(consS.ok ? [] : consS.issues);
    let repairMetaS = { applied: false, issues: issuesS };
    if (issuesS.length){
      const { ai: fixedS, repaired } = await attemptRepairWithModel(profile, { model, provider }, ai, issuesS);
      if (repaired){
        ai = fixedS;
        parsedS = AIResponse.safeParse(ai);
        const consS2 = checkCareerConstraints(parsedS.success ? parsedS.data : ai, profile);
        repairMetaS = { applied: true, issues: consS2.ok ? [] : consS2.issues };
      }
    }
    // Re-run sanitation after possible repair
    if (Array.isArray(ai?.careers)) {
      ai.careers = ai.careers.map((c)=> ({ ...c, skills: cleanBuckets(c?.skills, c?.name || '') }));
      ai.careers = dedupeSimilarCareers(ai.careers, CAREER_DIVERSITY_JACCARD);
      ai.careers = ai.careers.map(c => ({ ...c, rationale: (typeof c.rationale === 'string' && /seeded\s+fallback/i.test(c.rationale)) ? '' : c.rationale }));
      if (strictModel) {
        ai.careers = ai.careers.filter(c => {
          const sk = c?.skills || {};
          const cu = Array.isArray(sk.coreUnknown) ? sk.coreUnknown : [];
          const au = Array.isArray(sk.adjacentUnknown) ? sk.adjacentUnknown : [];
          return (cu.length + au.length) > 0;
        });
      }
    }
    // Ensure plan skeleton exists
    if (!Array.isArray(ai.learningPlan) || ai.learningPlan.length === 0) {
      const planLenS = desiredWeeks;
      ai.learningPlan = Array.from({ length: planLenS }, (_, i) => ({ week: i+1, milestones: [], tasks: [] }));
    }

    const role = (biasCareerS || ai?.careers?.[0]?.name || 'Entry-level Engineer');
    const paceS = Number(profile?.pace) === 3 || Number(profile?.pace) === 5 || Number(profile?.pace) === 7 ? Number(profile?.pace) : 5;
    const taskCapS = paceS === 3 ? 4 : paceS === 5 ? 5 : 7;
    const milestoneCapS = Math.min(4, Math.max(2, Math.round(taskCapS/2)));
    // Per-week target skills from top career unknowns
    const topCareerSkillsS = (ai?.careers?.[0]?.skills) || { coreUnknown: [], adjacentUnknown: [] };
    let perWeekSkillsS = [...(topCareerSkillsS.coreUnknown||[]), ...(topCareerSkillsS.adjacentUnknown||[])];
    if (perWeekSkillsS.length === 0 && !strictModel) {
      const roleLowerS = String(ai?.careers?.[0]?.name || role || '').toLowerCase();
      if (roleLowerS.includes('front')) {
        perWeekSkillsS = ['javascript','react','html','css','accessibility','responsive design'];
      } else if (roleLowerS.includes('ui') || roleLowerS.includes('ux')) {
        perWeekSkillsS = ['wireframing','prototyping','visual hierarchy','usability heuristics'];
      } else if (roleLowerS.includes('data') && roleLowerS.includes('analyst')) {
        perWeekSkillsS = ['sql','excel','tableau','python','statistics'];
      } else {
        perWeekSkillsS = ['problem solving','git','algorithms','data structures'];
      }
    }
    const totalWeeksPlanS = ai.learningPlan?.length || desiredWeeks;
    ai.learningPlan = ai.learningPlan.map((w, i) => {
      const milestones = ensureArray(w?.milestones);
      const tasks = ensureArray(w?.tasks);
      const needMilestones = milestones.length < 2;
      const needTasks = tasks.length < 3;
      const targetSkillS = perWeekSkillsS[i] || perWeekSkillsS[i % Math.max(1, perWeekSkillsS.length)] || (biasSkillS || interestSeeds[0] || role);
      const topic = targetSkillS;
      const topStrengthS = strengthSeeds.length ? strengthSeeds[0] : undefined;
      // Phase-based milestone templates for stream flow
      const corePhaseEndS = Math.max(1, Math.floor(totalWeeksPlanS * 0.5));
      const adjPhaseEndS = Math.max(corePhaseEndS + 1, Math.floor(totalWeeksPlanS * 0.75));
      let phasedMilestonesS = [];
      if (i < corePhaseEndS) {
        phasedMilestonesS = [
          `Understand key concepts of ${topic}`,
          `Implement a mini feature using ${topic}`
        ];
      } else if (i < adjPhaseEndS) {
        phasedMilestonesS = [
          `Apply ${topic} to support core skills`,
          `Build a small utility or refactor using ${topic}`
        ];
      } else if (i === totalWeeksPlanS - 2 && totalWeeksPlanS >= 3) {
        const coreA = perWeekSkillsS[0] || topic;
        const coreB = perWeekSkillsS[1] || topic;
        phasedMilestonesS = [
          `Integrate ${coreA} + ${coreB} in a cohesive mini-project`,
          `Prepare a checklist for gaps to polish next week`
        ];
      } else if (i === totalWeeksPlanS - 1) {
        phasedMilestonesS = [
          `Capstone: build and polish a project showcasing ${perWeekSkillsS.slice(0,3).join(', ') || topic}`,
          `Publish project (README, deployment) and reflect`
        ];
      } else {
        phasedMilestonesS = [
          `Master fundamentals for ${topic}`,
          `Build a mini project applying ${topic}`
        ];
      }
      const fillerMilestones = needMilestones ? dedup(phasedMilestonesS.concat([`Review concepts weekly and reflect`])).slice(0, 3) : [];
      const fillerTasks = needTasks ? dedup([
        `Study 45–60 mins (theory)`,
        `Practice 45–60 mins (hands-on)`,
        `Document learnings (notes repo)`,
        `Watch 1 high-quality tutorial and reproduce`,
        `Do 2–3 practice problems on the topic`
      ]).slice(0, 4) : [];
      const strengthTaskS = topStrengthS ? [`Leverage your ${topStrengthS} to accelerate this week's ${topic}: teach/explain, build a demo, or create a study guide.`] : [];
      const links = getLinksS(topic);
      const withLinks = (arr) => {
        const out = [...arr];
        if (links[0]) out[0] = `${out[0]} — ${links[0]}`;
        if (links[1] && out[1]) out[1] = `${out[1]} — ${links[1]}`;
        return out;
      };
      const mOut = (milestones.concat(fillerMilestones)).slice(0, milestoneCapS);
      const tOut = withLinks((strengthTaskS.concat(tasks).concat(fillerTasks)).slice(0, taskCapS));
      return { week: Number(w?.week) || (i+1), milestones: mOut, tasks: tOut };
    });

    // Interview prep enrichment (stream): target top unknowns and reference plan projects
    try {
      const topCareerNameS = ai?.careers?.[0]?.name || role;
      const topCoreUnknownsS = (ai?.careers?.[0]?.skills?.coreUnknown || []).slice(0, 3);
      const projectWeekS = Math.max(1, (ai.learningPlan?.length || 1) - 1);
      const projectHintS = ai.learningPlan?.[projectWeekS-1]?.milestones?.[0] || `Integration project using ${perWeekSkillsS.slice(0,2).join(' + ')}`;
      const baseQS = [
        `Explain how you would learn ${topCoreUnknownsS[0] || 'a new core skill'} and apply it in a ${topCareerNameS} role.`,
        `Walk through how ${topCoreUnknownsS[1] || 'an adjacent skill'} supports core tasks for a ${topCareerNameS}.`,
        `Debugging scenario: given a failing feature related to ${topCoreUnknownsS[2] || 'a core concept'}, how do you isolate and fix it?`,
        `Project review: describe trade-offs you made in your weekly project (week ${projectWeekS}).`,
        `Communication: how would you explain ${topCoreUnknownsS[0] || 'a complex topic'} to a beginner?`
      ];
      const baseSTARS = [
        `Situation: I set a goal to learn ${topCoreUnknownsS[0] || 'a key skill'} while building ${projectHintS}. Task: deliver a working feature by week ${projectWeekS}. Action: planned study + practice tasks; leveraged my ${strengthSeeds[0] || 'strength'} to accelerate. Result: shipped a working demo and documented learnings.`,
        `Situation: On ${projectHintS}, I faced a blocker related to ${topCoreUnknownsS[1] || 'a concept'}. Task: unblock without derailing the timeline. Action: reproduced issue, searched docs, tested a minimal fix, wrote tests. Result: resolved the blocker and improved reliability.`
      ];
      ai.interviewPrep = ai.interviewPrep || { questions: [], starTemplates: [] };
      if (!Array.isArray(ai.interviewPrep.questions) || ai.interviewPrep.questions.length < 5) {
        ai.interviewPrep.questions = baseQS;
      }
      if (!Array.isArray(ai.interviewPrep.starTemplates) || ai.interviewPrep.starTemplates.length < 2) {
        ai.interviewPrep.starTemplates = baseSTARS;
      }
    } catch {}

    // Ensure profile summary exists (stream)
    if (!ai.profileSummary || /Unable to parse/i.test(String(ai.profileSummary))) {
      ai.profileSummary = synthesizeProfileSummary(profile, ai?.careers?.[0]?.name || role);
    } else {
      ai.profileSummary = sanitizeProfileSummary(ai.profileSummary);
    }

    // Ensure profile summary exists
    if (!ai.profileSummary || /Unable to parse/i.test(String(ai.profileSummary))) {
      ai.profileSummary = synthesizeProfileSummary(profile, ai?.careers?.[0]?.name || role);
    } else {
      ai.profileSummary = sanitizeProfileSummary(ai.profileSummary);
    }

    // Absolute fallback: if still no careers (should be rare), seed 3 defaults
    if (!Array.isArray(ai.careers) || ai.careers.length === 0) {
      ai.careers = ensureMinimumCareers(profile, []);
      logDev('absolute career fallback applied');
    }

    // Seed progress if user id present
    const userId = profile.id || null;
    if (userId) {
      write({ stage: 'seeding', message: 'Saving and migrating progress' });
      try {
        db.prepare('INSERT INTO recommendations (user_id, result_json) VALUES (?, ?)').run(userId, JSON.stringify(ai));
        migrateProgressForPlan(Number(userId), ai.learningPlan);
      } catch (e) {
        // continue even if save fails
      }
    }

    // Validate & score
    const parsed = AIResponse.safeParse(ai);
    const quality = evaluateQuality(parsed.success ? parsed.data : ai, desiredWeeks);
    ai.meta = { validated: parsed.success, issues: parsed.success ? [] : parsed.error?.errors?.map(e=>e.message) || [], quality };
    // Attach provenance meta (coarse for stream)
    ai.meta = ai.meta || { source: provider === 'ollama' ? (parseFailed ? 'partial' : 'model') : 'model', desiredWeeks, fallbacks: { parseFailed, careersSeeded: !strictModel ? undefined : false, weeklySkillsSeeded: !strictModel ? undefined : false, resourcesFallbackUsed: undefined } };
    write({ stage: 'done', data: ai });
    res.end();
  } catch (err) {
    console.error('recommendStream error', err);
    try {
      res.write(JSON.stringify({ stage: 'error', message: err?.message || 'Unknown error' }) + '\n');
    } catch {}
    res.end();
  }
}
