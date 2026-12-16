-- VĂN HỌC SỐNG 10 – AI & 3D
-- Database Migration 001: Core Relational Schema (SQLite / PostgreSQL compatible)
-- Trường THPT Nguyễn Văn Linh, Phường Hòa Hiệp, tỉnh Đắk Lắk — Năm học 2026–2027

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_code TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  class_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('student', 'teacher')),
  password_hash TEXT,
  activation_code TEXT DEFAULT 'NVL2026',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'locked')),
  pledge_accepted INTEGER NOT NULL DEFAULT 0,
  pledge_accepted_at TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS lesson_progress (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  unit_id INTEGER NOT NULL,
  work_id TEXT NOT NULL,
  completed INTEGER NOT NULL DEFAULT 0,
  notes TEXT DEFAULT '',
  updated_at TEXT DEFAULT (datetime('now')),
  UNIQUE(user_id, work_id)
);

CREATE TABLE IF NOT EXISTS reading_journals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  unit_id INTEGER NOT NULL,
  work_title TEXT NOT NULL,
  read_date TEXT NOT NULL,
  impressive_detail TEXT NOT NULL,
  notable_language TEXT NOT NULL,
  personal_reflection TEXT NOT NULL,
  sgk_pages TEXT NOT NULL,
  question_1 TEXT NOT NULL,
  question_2 TEXT NOT NULL,
  handwriting_image TEXT DEFAULT '',
  teacher_status TEXT NOT NULL DEFAULT 'pending' CHECK (teacher_status IN ('pending', 'approved', 'revision_needed')),
  teacher_comment TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS infographics (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  unit_id INTEGER NOT NULL,
  work_title TEXT NOT NULL,
  a3_image TEXT DEFAULT '',
  digital_title TEXT NOT NULL,
  digital_nodes_json TEXT NOT NULL,
  verified_by_student INTEGER NOT NULL DEFAULT 0,
  teacher_comment TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS explorations_3d (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  scene_id TEXT NOT NULL,
  hotspot_id TEXT NOT NULL,
  answer_text TEXT DEFAULT '',
  role_played TEXT DEFAULT '',
  completed_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS character_dialogues (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  character_id TEXT NOT NULL,
  question TEXT NOT NULL,
  answer_sgk TEXT NOT NULL,
  answer_analysis TEXT NOT NULL,
  answer_roleplay TEXT NOT NULL,
  followup_question TEXT NOT NULL,
  sgk_ref TEXT NOT NULL,
  student_verified INTEGER NOT NULL DEFAULT 0,
  verification_note TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS essays (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  unit_id INTEGER NOT NULL,
  prompt_title TEXT NOT NULL,
  outline_text TEXT DEFAULT '',
  v1_image TEXT DEFAULT '',
  pii_masked_confirmed INTEGER NOT NULL DEFAULT 0,
  v1_handwritten_confirmed INTEGER NOT NULL DEFAULT 0,
  ocr_text TEXT DEFAULT '',
  ocr_verified INTEGER NOT NULL DEFAULT 0,
  ai_feedback_json TEXT DEFAULT '{}',
  revision_log_json TEXT DEFAULT '[]',
  v2_text TEXT DEFAULT '',
  revision_count INTEGER NOT NULL DEFAULT 0,
  vietnamese_errors_json TEXT DEFAULT '{}',
  peer_review_text TEXT DEFAULT '',
  rubric_scores_json TEXT DEFAULT '{}',
  teacher_score REAL,
  teacher_comment TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft_v1',
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS vietnamese_practice (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  score INTEGER NOT NULL,
  max_score INTEGER NOT NULL,
  mistakes_json TEXT DEFAULT '[]',
  completed_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS game_scores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  unit_id INTEGER NOT NULL,
  game_id TEXT NOT NULL,
  game_title TEXT NOT NULL,
  difficulty TEXT NOT NULL DEFAULT 'standard',
  score INTEGER NOT NULL,
  max_score INTEGER NOT NULL,
  duration_sec INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS forum_topics (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  unit_id INTEGER NOT NULL,
  format_type TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  group_assignment TEXT DEFAULT 'Cả lớp',
  time_limit_min INTEGER DEFAULT 15,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS forum_posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  topic_id INTEGER NOT NULL REFERENCES forum_topics(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  stance TEXT DEFAULT 'neutral',
  content TEXT NOT NULL,
  transcript TEXT DEFAULT '',
  ai_clarity_feedback TEXT DEFAULT '',
  attachment_name TEXT DEFAULT '',
  peer_rating INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS forum_votes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  topic_id INTEGER NOT NULL REFERENCES forum_topics(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  phase TEXT NOT NULL CHECK (phase IN ('pre', 'post')),
  choice TEXT NOT NULL CHECK (choice IN ('agree', 'disagree', 'neutral')),
  created_at TEXT DEFAULT (datetime('now')),
  UNIQUE(topic_id, user_id, phase)
);

CREATE TABLE IF NOT EXISTS daklak_research (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  topic_id TEXT NOT NULL,
  artifact_studied TEXT NOT NULL,
  verified_sources TEXT NOT NULL,
  findings TEXT NOT NULL,
  distinction_note TEXT NOT NULL,
  teacher_approved INTEGER NOT NULL DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS surveys (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  phase TEXT NOT NULL CHECK (phase IN ('pre', 'post')),
  answers_json TEXT NOT NULL,
  submitted_at TEXT DEFAULT (datetime('now')),
  UNIQUE(user_id, phase)
);

CREATE TABLE IF NOT EXISTS paper_grades (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  stage TEXT NOT NULL CHECK (stage IN ('dau_ki', 'giua_ki_1', 'cuoi_ki_1')),
  score REAL NOT NULL,
  note TEXT DEFAULT '',
  updated_at TEXT DEFAULT (datetime('now')),
  UNIQUE(user_id, stage)
);

CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
