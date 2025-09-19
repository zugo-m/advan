// Utilities to normalize and fuzzy‑match skills, with alias maps

export type AliasMap = Record<string, string>;

// Basic normalization: lowercase, replace separators with space, remove punctuation, collapse spaces
export function normalizeSkill(input: string): string {
  const s = String(input || '')
    .toLowerCase()
    .replace(/[+]/g, ' plus ')
    .replace(/[&]/g, ' and ')
    .replace(/[\/]/g, ' ')
    .replace(/[-_]/g, ' ')
    .replace(/[^a-z0-9\s.]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return s;
}

// Default alias map covering common variants seen in careers and resumes
export function defaultAliases(): AliasMap {
  const map: AliasMap = {
    'ui': 'user interface',
    'ux': 'user experience',
    'ui ux': 'ui/ux',
    'ui and ux': 'ui/ux',
    'ui ux designer': 'ui/ux designer',
    'visual design': 'visual design',
    'visual hierarchy': 'visual hierarchy',
    'usability heuristic': 'usability heuristics',
    'usability': 'usability heuristics',
    'wire frame': 'wireframing',
    'wireframes': 'wireframing',
    'proto typing': 'prototyping',
    'data analysis': 'data analytics',
    'data analyst': 'data analytics',
    'sql joins and aggregations': 'sql joins & aggregations',
    'joins and aggregations': 'sql joins & aggregations',
    'bi': 'power bi',
    'powerbi': 'power bi',
    'viz best practices': 'data visualization best practices',
    'pandas': 'python pandas',
    'stats basics': 'basic statistics',
  };
  return map;
}

export function canonicalize(input: string, aliases: AliasMap = defaultAliases()): string {
  const n = normalizeSkill(input);
  if (n in aliases) return aliases[n];
  // Try singular/plural simple heuristic
  if (n.endsWith('s')) {
    const singular = n.slice(0, -1);
    if (singular in aliases) return aliases[singular];
  }
  return n;
}

// Token Jaccard similarity with small substring fallback
export function tokenSimilarity(a: string, b: string): number {
  const A = new Set(normalizeSkill(a).split(' ').filter(Boolean));
  const B = new Set(normalizeSkill(b).split(' ').filter(Boolean));
  const inter = new Set([...A].filter(x => B.has(x)));
  const union = new Set([...A, ...B]);
  const jaccard = union.size ? (inter.size / union.size) : 0;
  return jaccard;
}

export function isFuzzyMatch(a: string, b: string, aliases: AliasMap = defaultAliases(), threshold = 0.6): boolean {
  const ca = canonicalize(a, aliases);
  const cb = canonicalize(b, aliases);
  if (ca === cb) return true;
  const sim = tokenSimilarity(ca, cb);
  if (sim >= threshold) return true;
  // substring fallback for multi-word phrases
  if (ca.length >= 4 && cb.includes(ca)) return true;
  if (cb.length >= 4 && ca.includes(cb)) return true;
  return false;
}

export function anyOverlap(userSkills: string[], candidate: string, aliases: AliasMap = defaultAliases(), threshold = 0.6): boolean {
  const cand = candidate;
  for (const u of userSkills) {
    if (isFuzzyMatch(u, cand, aliases, threshold)) return true;
  }
  return false;
}
