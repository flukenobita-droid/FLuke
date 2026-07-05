const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const dbPath = path.join(__dirname, '..', 'data', 'contrack.db');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

const subscriptionSchema = `
  CREATE TABLE IF NOT EXISTS plans (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    name_th TEXT,
    description TEXT,
    price_monthly REAL DEFAULT 0,
    price_yearly REAL DEFAULT 0,
    max_projects INTEGER DEFAULT 3,
    max_users INTEGER DEFAULT 1,
    features TEXT DEFAULT '[]',
    is_active INTEGER DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS subscriptions (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES users(id),
    plan_id TEXT REFERENCES plans(id),
    status TEXT DEFAULT 'active' CHECK (status IN ('active','cancelled','expired','trial')),
    billing_cycle TEXT CHECK (billing_cycle IN ('monthly','yearly','free')),
    start_date TEXT NOT NULL,
    end_date TEXT,
    trial_projects_used INTEGER DEFAULT 0,
    trial_projects_limit INTEGER DEFAULT 3,
    auto_renew INTEGER DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS subscription_payments (
    id TEXT PRIMARY KEY,
    subscription_id TEXT REFERENCES subscriptions(id),
    user_id TEXT REFERENCES users(id),
    amount REAL NOT NULL,
    currency TEXT DEFAULT 'THB',
    payment_method TEXT,
    payment_reference TEXT,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending','completed','failed','refunded')),
    billing_period TEXT,
    invoice_number TEXT,
    invoice_url TEXT,
    paid_at TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS invoices (
    id TEXT PRIMARY KEY,
    invoice_number TEXT UNIQUE NOT NULL,
    user_id TEXT REFERENCES users(id),
    subscription_id TEXT REFERENCES subscriptions(id),
    amount REAL NOT NULL,
    tax_amount REAL DEFAULT 0,
    total_amount REAL NOT NULL,
    status TEXT DEFAULT 'draft' CHECK (status IN ('draft','sent','paid','overdue','cancelled')),
    due_date TEXT,
    paid_at TEXT,
    notes TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS feature_usage (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES users(id),
    feature_key TEXT NOT NULL,
    usage_count INTEGER DEFAULT 0,
    last_used TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    UNIQUE(user_id, feature_key)
  );

  CREATE INDEX IF NOT EXISTS idx_sub_user ON subscriptions(user_id);
  CREATE INDEX IF NOT EXISTS idx_sub_status ON subscriptions(status);
  CREATE INDEX IF NOT EXISTS idx_payments_sub ON subscription_payments(subscription_id);
  CREATE INDEX IF NOT EXISTS idx_invoices_user ON invoices(user_id);
`;

function initSubscriptionSchema() {
  console.log('Adding subscription schema...');
  db.exec(subscriptionSchema);

  // Insert default plans
  const insertPlan = db.prepare('INSERT OR IGNORE INTO plans (id, name, name_th, description, price_monthly, price_yearly, max_projects, max_users, features) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');

  insertPlan.run(
    'free', 'Free Trial', 'ทดลองใช้ฟรี',
    'ใช้ได้ 3 โครงการแรกฟรี ไม่จำกัดวัน',
    0, 0, 3, 1,
    JSON.stringify([
      'basic_projects', 'basic_milestones', 'basic_payments',
      'basic_progress', 'basic_messages', 'basic_reports'
    ])
  );

  insertPlan.run(
    'premium_monthly', 'Premium Monthly', 'Premium รายเดือน',
    'ฟีเจอร์ครบ ไม่จำกัดโครงการ ทีมไม่จำกัด',
    1499, 14990, -1, -1,
    JSON.stringify([
      'unlimited_projects', 'unlimited_users', 'gantt_chart', 'kanban_board',
      'advanced_reports', 'pdf_export', 'realtime_notifications', 'line_notification',
      'multi_user', 'team_management', 'financial_forecasting', 'api_access',
      'custom_branding', 'priority_support', 'csv_export', 'audit_trail'
    ])
  );

  insertPlan.run(
    'premium_yearly', 'Premium Yearly', 'Premium รายปี',
    'ฟีเจอร์ครบ ไม่จำกัดโครงการ ทีมไม่จำกัด ประหยัดกว่า',
    1499, 14990, -1, -1,
    JSON.stringify([
      'unlimited_projects', 'unlimited_users', 'gantt_chart', 'kanban_board',
      'advanced_reports', 'pdf_export', 'realtime_notifications', 'line_notification',
      'multi_user', 'team_management', 'financial_forecasting', 'api_access',
      'custom_branding', 'priority_support', 'csv_export', 'audit_trail'
    ])
  );

  console.log('Subscription schema created!');
  db.close();
}

if (require.main === module) {
  initSubscriptionSchema();
}

module.exports = initSubscriptionSchema;
