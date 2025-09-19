// Simple keyword extraction heuristics for resume text
// This is intentionally lightweight and client-side.

export type ExtractedHints = {
  interests: string[];
  strengths: string[];
  experience: string[];
};

export type ExtractedSkill = { name: string; level: 'beginner'|'intermediate'|'advanced' };

const INTEREST_KEYWORDS = [
  'web development','mobile','data science','machine learning','ai','cloud','devops','cybersecurity','blockchain','ui','ux','product','backend','frontend','fullstack','computer vision','nlp','iot'
];

const STRENGTH_MARKERS = [
  'leadership','teamwork','communication','problem solving','analytical','logical thinking','self-motivated','detail-oriented','time management','adaptability','creativity','ownership'
];

const EXPERIENCE_HINTS = [
  'intern','internship','project','hackathon','freelance','volunteer','research','publication','competition'
];

function uniqueLower(a: string[]): string[] {
  const set = new Set(a.map(s => s.toLowerCase()));
  return Array.from(set);
}

export function extractFromResumeText(text: string): ExtractedHints {
  const t = text.toLowerCase();
  const interests: string[] = [];
  for (const k of INTEREST_KEYWORDS) if (t.includes(k)) interests.push(k);

  const strengths: string[] = [];
  for (const k of STRENGTH_MARKERS) if (t.includes(k)) strengths.push(k);

  const experience: string[] = [];
  // Extract simple project/intern markers with following words
  const words = t.split(/[^a-z0-9+#.]/).filter(Boolean);
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (EXPERIENCE_HINTS.includes(w)) {
      const phrase = words.slice(i, i+5).join(' ');
      experience.push(phrase);
    }
  }

  return {
    interests: uniqueLower(interests),
    strengths: uniqueLower(strengths),
    experience: uniqueLower(experience).slice(0, 10)
  };
}

// Basic skills extractor from resume text (multi-domain, heuristic)
const SKILL_KEYWORDS: Array<{ key: string; aliases: string[] }> = [
  { key: 'javascript', aliases: ['javascript','js','es6'] },
  { key: 'typescript', aliases: ['typescript','ts'] },
  { key: 'react', aliases: ['react','react.js','reactjs'] },
  { key: 'node.js', aliases: ['node','node.js','nodejs'] },
  { key: 'html', aliases: ['html','html5'] },
  { key: 'css', aliases: ['css','css3','tailwind','bootstrap'] },
  { key: 'git', aliases: ['git','github','gitlab'] },
  { key: 'linux', aliases: ['linux','ubuntu','debian'] },
  { key: 'sql', aliases: ['sql','mysql','postgres','sqlite'] },
  { key: 'python', aliases: ['python'] },
  { key: 'pandas', aliases: ['pandas'] },
  { key: 'numpy', aliases: ['numpy'] },
  { key: 'tableau', aliases: ['tableau'] },
  { key: 'power bi', aliases: ['power bi','powerbi','dax'] },
  { key: 'aws', aliases: ['aws','amazon web services'] },
  { key: 'ec2', aliases: ['ec2'] },
  { key: 's3', aliases: ['s3'] },
  { key: 'iam', aliases: ['iam'] },
  { key: 'docker', aliases: ['docker','containerization'] },
  { key: 'kubernetes', aliases: ['kubernetes','k8s'] },
  { key: 'figma', aliases: ['figma'] },
  { key: 'wireframing', aliases: ['wireframing','wireframe'] },
  { key: 'ux research', aliases: ['ux research','usability testing'] },
  { key: 'photoshop', aliases: ['photoshop'] },
  { key: 'statistics', aliases: ['statistics','statistical analysis'] },
  { key: 'excel', aliases: ['excel','spreadsheets'] },
  { key: 'tableau dashboards', aliases: ['tableau dashboards'] },
  { key: 'etl', aliases: ['etl','extract transform load'] },
  { key: 'airflow', aliases: ['airflow'] },
  { key: 'data warehousing', aliases: ['data warehousing','warehousing','snowflake','redshift','bigquery'] }
];

export function extractSkillsFromResume(text: string): ExtractedSkill[] {
  const t = text.toLowerCase();
  const taken = new Set<string>();
  const tokens = t.split(/[^a-z0-9+#.]/).filter(Boolean);
  const words = tokens.join(' ');
  const has = (alias: string) => words.includes(alias);

  const guessLevel = (name: string): 'beginner'|'intermediate'|'advanced' => {
    // simple heuristics based on nearby words
    const idx = words.indexOf(name.split(' ')[0]);
    const window = idx >= 0 ? words.slice(Math.max(0, idx - 40), Math.min(words.length, idx + 40)) : '';
    if (/advanced|expert|proficient|3\+\s*years|senior/.test(window)) return 'advanced';
    if (/intermediate|1-2\s*years|projects|hands-on/.test(window)) return 'intermediate';
    if (/beginner|basic|fresher|learning/.test(window)) return 'beginner';
    return 'beginner';
  };

  const out: ExtractedSkill[] = [];
  for (const item of SKILL_KEYWORDS) {
    for (const a of item.aliases) {
      if (has(a) && !taken.has(item.key)) {
        taken.add(item.key);
        out.push({ name: item.key, level: guessLevel(a) });
        break;
      }
    }
  }
  return out.slice(0, 20);
}
