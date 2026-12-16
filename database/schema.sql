-- ScopeGuard AI Relational Database Schema (SQLite / PostgreSQL compatible)

CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title VARCHAR(180) NOT NULL,
    client_name VARCHAR(120) NOT NULL DEFAULT 'Internal / Prospective Client',
    domain VARCHAR(60) NOT NULL DEFAULT 'SaaS',
    raw_brief TEXT NOT NULL,
    summary TEXT NOT NULL DEFAULT '',
    status VARCHAR(30) NOT NULL DEFAULT 'draft',
    target_timeline_weeks INTEGER NOT NULL DEFAULT 8,
    team_size INTEGER NOT NULL DEFAULT 3,
    hourly_rate REAL NOT NULL DEFAULT 95.0,
    contingency_pct REAL NOT NULL DEFAULT 15.0,
    readiness_score INTEGER NOT NULL DEFAULT 0,
    total_estimated_hours REAL NOT NULL DEFAULT 0.0,
    analysis_engine VARCHAR(40) NOT NULL DEFAULT 'pending',
    fallback_notice TEXT,
    architecture_json TEXT NOT NULL DEFAULT '{}',
    phase_breakdown_json TEXT NOT NULL DEFAULT '[]',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS requirements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL,
    code VARCHAR(20) NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(40) NOT NULL DEFAULT 'functional',
    priority VARCHAR(20) NOT NULL DEFAULT 'must_have',
    acceptance_criteria TEXT NOT NULL DEFAULT '',
    estimated_hours REAL NOT NULL DEFAULT 8.0,
    is_approved BOOLEAN NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS risk_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(50) NOT NULL DEFAULT 'scope_ambiguity',
    severity VARCHAR(20) NOT NULL DEFAULT 'medium',
    likelihood VARCHAR(20) NOT NULL DEFAULT 'medium',
    mitigation TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'open',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS clarification_questions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL,
    question TEXT NOT NULL,
    category VARCHAR(50) NOT NULL DEFAULT 'functional',
    priority VARCHAR(20) NOT NULL DEFAULT 'high',
    is_answered BOOLEAN NOT NULL DEFAULT 0,
    answer TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS workspace_settings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    default_hourly_rate REAL NOT NULL DEFAULT 95.0,
    default_contingency_pct REAL NOT NULL DEFAULT 15.0,
    default_team_size INTEGER NOT NULL DEFAULT 3,
    default_timeline_weeks INTEGER NOT NULL DEFAULT 8,
    preferred_ai_mode VARCHAR(30) NOT NULL DEFAULT 'auto',
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);
CREATE INDEX IF NOT EXISTS idx_requirements_project ON requirements(project_id);
CREATE INDEX IF NOT EXISTS idx_risks_project ON risk_items(project_id);
CREATE INDEX IF NOT EXISTS idx_clarifications_project ON clarification_questions(project_id);
