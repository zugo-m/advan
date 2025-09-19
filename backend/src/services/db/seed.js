import db from './index.js';

const careers = [
  { name: 'Software Engineer', description: 'Builds software applications and systems.' },
  { name: 'Data Scientist', description: 'Analyzes data to derive insights and build models.' },
  { name: 'Cybersecurity Analyst', description: 'Protects systems and networks from threats.' },
  { name: 'UI/UX Designer', description: 'Designs user interfaces and experiences.' },
  { name: 'Cloud Engineer', description: 'Designs and maintains cloud infrastructure.' }
];

const skills = {
  'Software Engineer': {
    core: ['Data Structures', 'Algorithms', 'Version Control', 'Testing'],
    adjacent: ['System Design', 'DevOps', 'Databases']
  },
  'Data Scientist': {
    core: ['Python', 'Statistics', 'Machine Learning', 'Data Wrangling'],
    adjacent: ['SQL', 'Deep Learning', 'MLOps']
  },
  'Cybersecurity Analyst': {
    core: ['Network Security', 'Threat Analysis', 'SIEM'],
    adjacent: ['Scripting', 'Cloud Security']
  },
  'UI/UX Designer': {
    core: ['User Research', 'Wireframing', 'Prototyping'],
    adjacent: ['Design Systems', 'Front-end Basics']
  },
  'Cloud Engineer': {
    core: ['Cloud Services', 'IaC', 'Monitoring'],
    adjacent: ['Kubernetes', 'Security']
  }
};

const clear = db.prepare('DELETE FROM career_skills');
clear.run();
db.prepare('DELETE FROM careers').run();

for (const c of careers) {
  const info = db.prepare('INSERT INTO careers (name, description) VALUES (?, ?)').run(c.name, c.description);
  const cid = info.lastInsertRowid;
  const { core = [], adjacent = [] } = skills[c.name] || {};
  for (const s of core) {
    db.prepare('INSERT INTO career_skills (career_id, name, type) VALUES (?, ?, ?)').run(cid, s, 'core');
  }
  for (const s of adjacent) {
    db.prepare('INSERT INTO career_skills (career_id, name, type) VALUES (?, ?, ?)').run(cid, s, 'adjacent');
  }
}

console.log('Seeded careers and skills');

// Seed assessments and questions (idempotent reset)
try {
  db.prepare('DELETE FROM attempts').run();
} catch {}
try {
  db.prepare('DELETE FROM questions').run();
  db.prepare('DELETE FROM assessments').run();
} catch {}

const assessInfo = db.prepare('INSERT INTO assessments (name, role) VALUES (?, ?)').run('Frontend Basics', 'frontend_dev');
const assessId = assessInfo.lastInsertRowid;

const qStmt = db.prepare('INSERT INTO questions (assessment_id, skill, prompt, choices_json, correct_index) VALUES (?, ?, ?, ?, ?)');
qStmt.run(assessId, 'javascript', 'Which of the following is NOT a primitive in JS?', JSON.stringify(['string','number','boolean','array']), 3);
qStmt.run(assessId, 'react', 'Which hook is used for side effects?', JSON.stringify(['useState','useEffect','useMemo','useRef']), 1);
qStmt.run(assessId, 'html', 'Which tag defines a navigation section?', JSON.stringify(['<header>','<nav>','<section>','<aside>']), 1);
qStmt.run(assessId, 'css', 'Which CSS property controls text size?', JSON.stringify(['font-weight','font-style','font-size','text-size']), 2);
qStmt.run(assessId, 'git', 'Which command creates a new branch?', JSON.stringify(['git switch -c','git start','git branch -n','git create']), 0);

console.log('Seeded assessment and questions');

// Seed curated skills/resources
try {
  db.prepare('DELETE FROM resources').run();
  db.prepare('DELETE FROM skill_prereqs').run();
  db.prepare('DELETE FROM skills').run();
} catch {}

const skillsToInsert = [
  { key: 'javascript', name: 'JavaScript' },
  { key: 'react', name: 'React' },
  { key: 'html', name: 'HTML' },
  { key: 'css', name: 'CSS' },
  { key: 'sql', name: 'SQL' }
];
const insSkill = db.prepare('INSERT INTO skills (key, name) VALUES (?, ?)');
for (const s of skillsToInsert) insSkill.run(s.key, s.name);

const getSkill = (key) => db.prepare('SELECT id FROM skills WHERE key = ?').get(key)?.id;
const sid = {
  javascript: getSkill('javascript'),
  react: getSkill('react'),
  html: getSkill('html'),
  css: getSkill('css'),
  sql: getSkill('sql')
};

const insRes = db.prepare('INSERT INTO resources (skill_id, url, title, type, provider, level, rating, free, duration_min) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
// JavaScript
insRes.run(sid.javascript, 'https://developer.mozilla.org/en-US/docs/Web/JavaScript', 'MDN JavaScript Guide', 'article', 'MDN', 'beginner', 5, 1, null);
insRes.run(sid.javascript, 'https://www.freecodecamp.org/learn/javascript-algorithms-and-data-structures', 'JS Algorithms & Data Structures', 'course', 'freeCodeCamp', 'beginner', 5, 1, null);
// React
insRes.run(sid.react, 'https://react.dev/learn', 'React Official Docs', 'article', 'React', 'beginner', 5, 1, null);
insRes.run(sid.react, 'https://www.freecodecamp.org/news/learn-react-by-building-a-simple-app', 'Learn React by Building an App', 'tutorial', 'freeCodeCamp', 'beginner', 4, 1, 120);
// HTML & CSS
insRes.run(sid.html, 'https://developer.mozilla.org/en-US/docs/Web/HTML', 'MDN HTML', 'article', 'MDN', 'beginner', 5, 1, null);
insRes.run(sid.css, 'https://developer.mozilla.org/en-US/docs/Web/CSS', 'MDN CSS', 'article', 'MDN', 'beginner', 5, 1, null);
// SQL
insRes.run(sid.sql, 'https://www.khanacademy.org/computing/computer-programming/sql', 'Intro to SQL', 'course', 'Khan Academy', 'beginner', 4, 1, null);

console.log('Seeded curated skills and resources');
