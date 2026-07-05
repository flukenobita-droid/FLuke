const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const dbPath = path.join(__dirname, '..', 'data', 'contrack.db');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

function genId() {
  return [...Array(32)].map(() => Math.floor(Math.random() * 16).toString(16)).join('');
}

const users = [
  { email: 'owner@demo.com', password: 'demo123', first_name: 'Somchai', last_name: 'Jaidee', role: 'owner', company: 'Thai Development Co., Ltd.' },
  { email: 'contractor@demo.com', password: 'demo123', first_name: 'Prasert', last_name: 'Sukjai', role: 'contractor', company: 'Sukjai Construction' },
  { email: 'engineer@demo.com', password: 'demo123', first_name: 'Nattapong', last_name: 'Wiset', role: 'engineer', company: 'Wiset Engineering' },
  { email: 'pm@demo.com', password: 'demo123', first_name: 'Kannika', last_name: 'Tong', role: 'project_manager', company: 'Thai Development Co., Ltd.' },
  { email: 'finance@demo.com', password: 'demo123', first_name: 'Waraporn', last_name: 'Meesuk', role: 'finance', company: 'Thai Development Co., Ltd.' },
];

async function seed() {
  console.log('Seeding database...');

  const insertUser = db.prepare('INSERT OR IGNORE INTO users (id, email, password, first_name, last_name, role, company) VALUES (?, ?, ?, ?, ?, ?, ?)');
  const userIds = [];

  for (const u of users) {
    const hash = await bcrypt.hash(u.password, 10);
    const id = genId();
    insertUser.run(id, u.email, hash, u.first_name, u.last_name, u.role, u.company);
    userIds.push(id);
  }

  // Get actual IDs from DB
  const allUsers = db.prepare('SELECT id, role FROM users ORDER BY rowid').all();
  const ownerId = allUsers.find(u => u.role === 'owner')?.id;
  const contractorId = allUsers.find(u => u.role === 'contractor')?.id;
  const engineerId = allUsers.find(u => u.role === 'engineer')?.id;
  const pmId = allUsers.find(u => u.role === 'project_manager')?.id;

  const projectId = genId();
  const insertProject = db.prepare('INSERT OR IGNORE INTO projects (id, name, description, location, start_date, end_date, estimated_budget, status, owner_id, project_manager_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
  insertProject.run(projectId, 'Riverside Condo Phase 2', '30-story residential condominium with 450 units', 'Sukhumvit Soi 39, Bangkok', '2025-01-15', '2026-12-31', 850000000, 'active', ownerId, pmId);

  const insertMember = db.prepare('INSERT OR IGNORE INTO project_members (id, project_id, user_id, role) VALUES (?, ?, ?, ?)');
  insertMember.run(genId(), projectId, ownerId, 'owner');
  insertMember.run(genId(), projectId, contractorId, 'contractor');
  insertMember.run(genId(), projectId, engineerId, 'engineer');
  insertMember.run(genId(), projectId, pmId, 'project_manager');

  const poId = genId();
  const insertPO = db.prepare('INSERT OR IGNORE INTO purchase_orders (id, po_number, project_id, contractor_id, title, description, contract_value, tax_rate, retention_rate, payment_terms, status, created_by, signed_by_owner, signed_by_contractor) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
  insertPO.run(poId, 'PO-2025-001', projectId, contractorId, 'Main Construction Contract - Riverside Condo Phase 2', 'Complete construction of 30-story condominium including foundation, structure, MEP, and finishing works.', 850000000, 7, 5, 'Progress payments monthly based on completed milestones', 'active', ownerId, 1, 1);

  const milestones = [
    { title: 'Site Preparation & Foundation', phase: 'Phase 1', seq: 1, pct: 15, amt: 127500000, start: '2025-01-15', end: '2025-04-30', status: 'approved', progress: 100 },
    { title: 'Structure & Core', phase: 'Phase 2', seq: 2, pct: 30, amt: 255000000, start: '2025-05-01', end: '2025-11-30', status: 'in_progress', progress: 65 },
    { title: 'MEP Rough-in', phase: 'Phase 3', seq: 3, pct: 20, amt: 170000000, start: '2025-09-01', end: '2026-03-31', status: 'in_progress', progress: 20 },
    { title: 'Interior Finishing', phase: 'Phase 4', seq: 4, pct: 25, amt: 212500000, start: '2026-01-01', end: '2026-09-30', status: 'pending', progress: 0 },
    { title: 'Exterior & Landscaping', phase: 'Phase 5', seq: 5, pct: 10, amt: 85000000, start: '2026-06-01', end: '2026-11-30', status: 'pending', progress: 0 },
  ];

  const insertMilestone = db.prepare('INSERT OR IGNORE INTO milestones (id, project_id, po_id, title, phase, sequence_order, payment_percentage, payment_amount, planned_start_date, planned_end_date, status, progress_percentage, submitted_by, approved_by, approved_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
  const milestoneIds = [];

  for (const m of milestones) {
    const msId = genId();
    milestoneIds.push(msId);
    insertMilestone.run(msId, projectId, poId, m.title, m.phase, m.seq, m.pct, m.amt, m.start, m.end, m.status, m.progress, contractorId, engineerId, m.status === 'approved' ? new Date().toISOString() : null);
  }

  const insertPayment = db.prepare('INSERT OR IGNORE INTO payments (id, payment_number, milestone_id, po_id, project_id, contractor_id, amount, tax_amount, retention_amount, net_amount, status, approved_at, due_date, paid_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
  insertPayment.run(genId(), 'INV-2025-001', milestoneIds[0], poId, projectId, contractorId, 127500000, 8925000, 6375000, 112200000, 'paid', new Date().toISOString(), '2025-06-15', '2025-05-15');
  insertPayment.run(genId(), 'INV-2025-002', milestoneIds[1], poId, projectId, contractorId, 165750000, 11602500, 8287500, 145860000, 'approved', new Date().toISOString(), '2025-07-15', null);

  const insertBOQ = db.prepare('INSERT OR IGNORE INTO boq_items (id, project_id, item_number, description, unit, quantity, unit_price, total_price, category) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
  const boqItems = [
    { num: '01', desc: 'Site Clearing & Grubbing', unit: 'sq.m', qty: 5000, price: 120, cat: 'Earthworks' },
    { num: '02', desc: 'Excavation Works', unit: 'cu.m', qty: 15000, price: 350, cat: 'Earthworks' },
    { num: '03', desc: 'Concrete Foundation (C30)', unit: 'cu.m', qty: 8000, price: 4500, cat: 'Concrete' },
    { num: '04', desc: 'Reinforcement Steel (SD40)', unit: 'kg', qty: 500000, price: 42, cat: 'Structural' },
    { num: '05', desc: 'Structural Steel Columns', unit: 'kg', qty: 200000, price: 65, cat: 'Structural' },
    { num: '06', desc: 'Ready-mix Concrete (C35)', unit: 'cu.m', qty: 25000, price: 3800, cat: 'Concrete' },
    { num: '07', desc: 'Masonry Blocks', unit: 'pcs', qty: 150000, price: 28, cat: 'Finishing' },
    { num: '08', desc: 'Plastering Works', unit: 'sq.m', qty: 80000, price: 180, cat: 'Finishing' },
    { num: '09', desc: 'Floor Tiles', unit: 'sq.m', qty: 45000, price: 850, cat: 'Finishing' },
    { num: '10', desc: 'Paint Works', unit: 'sq.m', qty: 120000, price: 150, cat: 'Finishing' },
  ];

  for (const b of boqItems) {
    insertBOQ.run(genId(), projectId, b.num, b.desc, b.unit, b.qty, b.price, b.qty * b.price, b.cat);
  }

  db.close();
  console.log('Database seeded successfully!');
  console.log('\nDemo accounts:');
  users.forEach(u => console.log(`  ${u.email} / ${u.password} (${u.role})`));
}

seed().catch(err => { console.error('Seed error:', err); process.exit(1); });
