const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const dbPath = path.join(__dirname, '..', 'data', 'contrack.db');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

const schema = `
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('owner','contractor','engineer','project_manager','finance')),
    company TEXT,
    phone TEXT,
    avatar_url TEXT,
    is_active INTEGER DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    name TEXT NOT NULL,
    description TEXT,
    location TEXT,
    latitude REAL,
    longitude REAL,
    start_date TEXT,
    end_date TEXT,
    estimated_budget REAL,
    status TEXT DEFAULT 'planning' CHECK (status IN ('planning','active','on_hold','completed','cancelled')),
    owner_id TEXT REFERENCES users(id),
    project_manager_id TEXT REFERENCES users(id),
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS project_members (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
    user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
    role TEXT NOT NULL,
    joined_at TEXT DEFAULT (datetime('now')),
    UNIQUE(project_id, user_id)
  );

  CREATE TABLE IF NOT EXISTS purchase_orders (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    po_number TEXT UNIQUE NOT NULL,
    project_id TEXT REFERENCES projects(id),
    contractor_id TEXT REFERENCES users(id),
    title TEXT NOT NULL,
    description TEXT,
    contract_value REAL NOT NULL,
    tax_rate REAL DEFAULT 0,
    retention_rate REAL DEFAULT 0,
    payment_terms TEXT,
    status TEXT DEFAULT 'draft' CHECK (status IN ('draft','pending_approval','approved','active','completed','cancelled')),
    document_url TEXT,
    signed_by_owner INTEGER DEFAULT 0,
    signed_by_contractor INTEGER DEFAULT 0,
    signed_at TEXT,
    created_by TEXT REFERENCES users(id),
    approved_by TEXT REFERENCES users(id),
    approved_at TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS boq_items (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
    item_number TEXT NOT NULL,
    description TEXT NOT NULL,
    unit TEXT,
    quantity REAL,
    unit_price REAL,
    total_price REAL,
    category TEXT,
    version INTEGER DEFAULT 1,
    status TEXT DEFAULT 'active',
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS drawings (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    drawing_number TEXT,
    revision TEXT,
    file_url TEXT NOT NULL,
    file_size INTEGER,
    uploaded_by TEXT REFERENCES users(id),
    version INTEGER DEFAULT 1,
    notes TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS milestones (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
    po_id TEXT REFERENCES purchase_orders(id),
    title TEXT NOT NULL,
    description TEXT,
    phase TEXT,
    sequence_order INTEGER DEFAULT 0,
    payment_percentage REAL,
    payment_amount REAL,
    planned_start_date TEXT,
    planned_end_date TEXT,
    actual_start_date TEXT,
    actual_end_date TEXT,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending','in_progress','inspection_requested','under_review','approved','rejected','paid','cancelled')),
    progress_percentage REAL DEFAULT 0,
    submitted_by TEXT REFERENCES users(id),
    submitted_at TEXT,
    approved_by TEXT REFERENCES users(id),
    approved_at TEXT,
    rejection_reason TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS work_progress (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    milestone_id TEXT REFERENCES milestones(id) ON DELETE CASCADE,
    project_id TEXT REFERENCES projects(id),
    reporter_id TEXT REFERENCES users(id),
    report_date TEXT NOT NULL,
    progress_percentage REAL,
    description TEXT,
    work_done TEXT,
    issues TEXT,
    weather TEXT,
    manpower_count INTEGER,
    equipment_list TEXT,
    photo_urls TEXT,
    video_urls TEXT,
    latitude REAL,
    longitude REAL,
    verified_by TEXT REFERENCES users(id),
    verified_at TEXT,
    verification_notes TEXT,
    status TEXT DEFAULT 'submitted' CHECK (status IN ('draft','submitted','verified','rejected')),
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS inspections (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    milestone_id TEXT REFERENCES milestones(id),
    project_id TEXT REFERENCES projects(id),
    inspector_id TEXT REFERENCES users(id),
    inspection_date TEXT,
    scheduled_date TEXT,
    type TEXT DEFAULT 'milestone_review',
    result TEXT CHECK (result IN ('pending','approved','rejected','conditional')),
    score REAL,
    comments TEXT,
    checklist TEXT,
    signature_url TEXT,
    photos TEXT,
    status TEXT DEFAULT 'scheduled' CHECK (status IN ('scheduled','in_progress','completed','cancelled')),
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS payments (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    payment_number TEXT UNIQUE NOT NULL,
    milestone_id TEXT REFERENCES milestones(id),
    po_id TEXT REFERENCES purchase_orders(id),
    project_id TEXT REFERENCES projects(id),
    contractor_id TEXT REFERENCES users(id),
    amount REAL NOT NULL,
    tax_amount REAL DEFAULT 0,
    retention_amount REAL DEFAULT 0,
    net_amount REAL NOT NULL,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending','submitted','approved','processing','paid','rejected','overdue')),
    requested_at TEXT,
    approved_by TEXT REFERENCES users(id),
    approved_at TEXT,
    paid_at TEXT,
    payment_method TEXT,
    payment_reference TEXT,
    due_date TEXT,
    notes TEXT,
    invoice_url TEXT,
    receipt_url TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS payment_history (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    payment_id TEXT REFERENCES payments(id) ON DELETE CASCADE,
    action TEXT NOT NULL,
    performed_by TEXT REFERENCES users(id),
    previous_status TEXT,
    new_status TEXT,
    notes TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
    milestone_id TEXT REFERENCES milestones(id),
    sender_id TEXT REFERENCES users(id),
    content TEXT NOT NULL,
    file_url TEXT,
    file_name TEXT,
    is_read INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT,
    reference_id TEXT,
    reference_type TEXT,
    is_read INTEGER DEFAULT 0,
    link TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS audit_trail (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    user_id TEXT REFERENCES users(id),
    user_email TEXT,
    action TEXT NOT NULL,
    entity_type TEXT,
    entity_id TEXT,
    previous_value TEXT,
    new_value TEXT,
    ip_address TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_projects_owner ON projects(owner_id);
  CREATE INDEX IF NOT EXISTS idx_po_project ON purchase_orders(project_id);
  CREATE INDEX IF NOT EXISTS idx_milestones_project ON milestones(project_id);
  CREATE INDEX IF NOT EXISTS idx_payments_project ON payments(project_id);
  CREATE INDEX IF NOT EXISTS idx_payments_contractor ON payments(contractor_id);
  CREATE INDEX IF NOT EXISTS idx_progress_milestone ON work_progress(milestone_id);
  CREATE INDEX IF NOT EXISTS idx_inspections_milestone ON inspections(milestone_id);
  CREATE INDEX IF NOT EXISTS idx_messages_project ON messages(project_id);
  CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
  CREATE INDEX IF NOT EXISTS idx_audit_user ON audit_trail(user_id);
  CREATE INDEX IF NOT EXISTS idx_audit_entity ON audit_trail(entity_type, entity_id);
`;

function initDatabase() {
  console.log('Initializing SQLite database schema...');
  db.exec(schema);
  console.log('Database schema created successfully!');
  db.close();
}

if (require.main === module) {
  initDatabase();
}

module.exports = initDatabase;
