import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';

dotenv.config();
const dataDir = process.env.DATA_DIR || path.resolve(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
const dbPath = path.join(dataDir, 'ska.db');

const db = new Database(dbPath);

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_json TEXT NOT NULL,
  label TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS careers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  description TEXT
);

CREATE TABLE IF NOT EXISTS career_skills (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  career_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  type TEXT CHECK(type IN ('core','adjacent')) NOT NULL,
  FOREIGN KEY (career_id) REFERENCES careers(id)
);

CREATE TABLE IF NOT EXISTS recommendations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  result_json TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Sessions for guest auth
CREATE TABLE IF NOT EXISTS sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  token TEXT NOT NULL UNIQUE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  last_seen_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  expires_at DATETIME,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS progress (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  week INTEGER NOT NULL,
  kind TEXT CHECK(kind IN ('milestone','task')) NOT NULL,
  item_index INTEGER NOT NULL,
  text TEXT NOT NULL,
  done INTEGER DEFAULT 0,
  time_spent_min INTEGER DEFAULT 0,
  completed_at DATETIME,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Analytics events
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  type TEXT NOT NULL,
  payload_json TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Feature flags
CREATE TABLE IF NOT EXISTS feature_flags (
  key TEXT PRIMARY KEY,
  enabled INTEGER NOT NULL DEFAULT 0,
  payload_json TEXT,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Assessments (quiz engine)
CREATE TABLE IF NOT EXISTS assessments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  role TEXT
);

CREATE TABLE IF NOT EXISTS questions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  assessment_id INTEGER NOT NULL,
  skill TEXT,
  prompt TEXT NOT NULL,
  choices_json TEXT NOT NULL,
  correct_index INTEGER NOT NULL,
  FOREIGN KEY (assessment_id) REFERENCES assessments(id)
);

CREATE TABLE IF NOT EXISTS attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  assessment_id INTEGER NOT NULL,
  score INTEGER NOT NULL,
  details_json TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (assessment_id) REFERENCES assessments(id)
);

-- Content quality: skills and resources
CREATE TABLE IF NOT EXISTS skills (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  key TEXT UNIQUE,
  name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS skill_prereqs (
  skill_id INTEGER NOT NULL,
  depends_on_skill_id INTEGER NOT NULL,
  PRIMARY KEY (skill_id, depends_on_skill_id),
  FOREIGN KEY (skill_id) REFERENCES skills(id),
  FOREIGN KEY (depends_on_skill_id) REFERENCES skills(id)
);

CREATE TABLE IF NOT EXISTS resources (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  skill_id INTEGER,
  url TEXT NOT NULL,
  title TEXT,
  type TEXT,
  provider TEXT,
  level TEXT,
  rating INTEGER,
  free INTEGER DEFAULT 1,
  duration_min INTEGER,
  FOREIGN KEY (skill_id) REFERENCES skills(id)
);

-- Per-user resources (bookmarks/custom)
CREATE TABLE IF NOT EXISTS user_resources (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  skill_key TEXT,
  url TEXT NOT NULL,
  title TEXT,
  notes TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);
 
-- Resource ratings (per-user)
CREATE TABLE IF NOT EXISTS resource_ratings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  resource_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(resource_id, user_id),
  FOREIGN KEY (resource_id) REFERENCES resources(id),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Reminders for email/whatsapp scheduling
CREATE TABLE IF NOT EXISTS reminders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  channel TEXT CHECK(channel IN ('email','whatsapp')) NOT NULL,
  address TEXT NOT NULL,
  title TEXT,
  message TEXT,
  run_at DATETIME NOT NULL,
  sent_at DATETIME,
  error TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Weekly check-ins (feedback loop)
CREATE TABLE IF NOT EXISTS weekly_checkins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  week INTEGER NOT NULL,
  rating TEXT CHECK(rating IN ('easy','ok','hard')) NOT NULL,
  blockers TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, week),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Interview practice attempts
CREATE TABLE IF NOT EXISTS interview_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  question TEXT,
  transcript_text TEXT,
  file_path TEXT,
  score_json TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);
`);

// Ensure 'label' column exists (for older DBs created before the column was added)
try {
  const cols = db.prepare("PRAGMA table_info(users)").all();
  const hasLabel = cols.some(c => c.name === 'label');
  if (!hasLabel) {
    db.prepare('ALTER TABLE users ADD COLUMN label TEXT').run();
  }
} catch (e) {
  // ignore if already exists
}

// Safe migrations for progress new columns
try {
  const pcols = db.prepare("PRAGMA table_info(progress)").all();
  const hasTime = pcols.some(c => c.name === 'time_spent_min');
  const hasCompletedAt = pcols.some(c => c.name === 'completed_at');
  if (!hasTime) db.prepare('ALTER TABLE progress ADD COLUMN time_spent_min INTEGER DEFAULT 0').run();
  if (!hasCompletedAt) db.prepare('ALTER TABLE progress ADD COLUMN completed_at DATETIME').run();
} catch (e) {
  // ignore
}

// Safe migrations for sessions table
try {
  db.prepare("CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token)").run();
  db.prepare("CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id)").run();
} catch (e) {
  // ignore
}

export default db;
