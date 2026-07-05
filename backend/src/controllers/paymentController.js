const pool = require('../config/db');

function genId() {
  return [...Array(32)].map(() => Math.floor(Math.random() * 16).toString(16)).join('');
}

exports.getPayments = async (req, res) => {
  try {
    const { project_id, status, contractor_id } = req.query;
    let query = `SELECT pay.*, m.title as milestone_title, po.po_number, p.name as project_name,
      u.first_name || ' ' || u.last_name as contractor_name,
      a.first_name || ' ' || a.last_name as approved_by_name
      FROM payments pay
      LEFT JOIN milestones m ON pay.milestone_id=m.id
      LEFT JOIN purchase_orders po ON pay.po_id=po.id
      LEFT JOIN projects p ON pay.project_id=p.id
      LEFT JOIN users u ON pay.contractor_id=u.id
      LEFT JOIN users a ON pay.approved_by=a.id WHERE 1=1`;
    const params = [];
    if (project_id) { params.push(project_id); query += ` AND pay.project_id=?`; }
    if (status) { params.push(status); query += ` AND pay.status=?`; }
    if (contractor_id) { params.push(contractor_id); query += ` AND pay.contractor_id=?`; }
    query += ' ORDER BY pay.created_at DESC';
    const result = pool.query(query, params);
    res.json({ payments: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.getPayment = async (req, res) => {
  try {
    const result = pool.query(
      `SELECT pay.*, m.title as milestone_title, po.po_number, po.contract_value, p.name as project_name,
       u.first_name || ' ' || u.last_name as contractor_name,
       a.first_name || ' ' || a.last_name as approved_by_name
       FROM payments pay
       LEFT JOIN milestones m ON pay.milestone_id=m.id
       LEFT JOIN purchase_orders po ON pay.po_id=po.id
       LEFT JOIN projects p ON pay.project_id=p.id
       LEFT JOIN users u ON pay.contractor_id=u.id
       LEFT JOIN users a ON pay.approved_by=a.id
       WHERE pay.id=?`, [req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Payment not found' });
    const history = pool.query(
      `SELECT ph.*, u.first_name || ' ' || u.last_name as performed_by_name
       FROM payment_history ph LEFT JOIN users u ON ph.performed_by=u.id
       WHERE ph.payment_id=? ORDER BY ph.created_at`, [req.params.id]
    );
    const payment = result.rows[0];
    payment.history = history.rows;
    res.json({ payment });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.requestPayment = async (req, res) => {
  try {
    const { milestone_id } = req.body;
    const milestone = pool.query('SELECT * FROM milestones WHERE id=?', [milestone_id]);
    if (milestone.rows.length === 0) return res.status(404).json({ error: 'Milestone not found' });
    const ms = milestone.rows[0];
    if (ms.status !== 'approved') return res.status(400).json({ error: 'Milestone must be approved before payment' });
    const existing = pool.query('SELECT id FROM payments WHERE milestone_id=? AND status NOT IN (?,?)', [milestone_id, 'rejected', 'cancelled']);
    if (existing.rows.length > 0) return res.status(409).json({ error: 'Payment already requested for this milestone' });
    const count = pool.query('SELECT COUNT(*) as c FROM payments');
    const payNum = `INV-${new Date().getFullYear()}-${String(count.rows[0].c + 1).padStart(3, '0')}`;
    const po = pool.query('SELECT * FROM purchase_orders WHERE id=?', [ms.po_id]);
    const taxAmount = ms.payment_amount * (po.rows[0]?.tax_rate || 0) / 100;
    const retentionAmount = ms.payment_amount * (po.rows[0]?.retention_rate || 0) / 100;
    const netAmount = ms.payment_amount + taxAmount - retentionAmount;
    const dueDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const id = genId();
    pool.query(
      `INSERT INTO payments (id, payment_number, milestone_id, po_id, project_id, contractor_id, amount, tax_amount, retention_amount, net_amount, status, requested_at, due_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'submitted', datetime('now'), ?)`,
      [id, payNum, milestone_id, ms.po_id, ms.project_id, ms.submitted_by, ms.payment_amount, taxAmount, retentionAmount, netAmount, dueDate]
    );
    pool.query(
      'INSERT INTO payment_history (id, payment_id, action, performed_by, new_status, notes) VALUES (?, ?, ?, ?, ?, ?)',
      [genId(), id, 'Payment requested', req.user.id, 'submitted', 'Payment request created for approved milestone']
    );
    const result = pool.query('SELECT * FROM payments WHERE id=?', [id]);
    res.status(201).json({ payment: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.approvePayment = async (req, res) => {
  try {
    pool.query(
      `UPDATE payments SET status='approved', approved_by=?, approved_at=datetime('now'), updated_at=datetime('now')
       WHERE id=? AND status='submitted'`,
      [req.user.id, req.params.id]
    );
    const result = pool.query('SELECT * FROM payments WHERE id=?', [req.params.id]);
    if (result.rows.length === 0) return res.status(400).json({ error: 'Payment cannot be approved' });
    pool.query(
      'INSERT INTO payment_history (id, payment_id, action, performed_by, previous_status, new_status, notes) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [genId(), req.params.id, 'Payment approved', req.user.id, 'submitted', 'approved', 'Payment approved by finance/owner']
    );
    res.json({ payment: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.processPayment = async (req, res) => {
  try {
    const { payment_method, payment_reference } = req.body;
    pool.query(
      `UPDATE payments SET status='paid', payment_method=?, payment_reference=?, paid_at=datetime('now'), updated_at=datetime('now')
       WHERE id=? AND status='approved'`,
      [payment_method, payment_reference, req.params.id]
    );
    const result = pool.query('SELECT * FROM payments WHERE id=?', [req.params.id]);
    if (result.rows.length === 0) return res.status(400).json({ error: 'Payment cannot be processed' });
    pool.query(
      'INSERT INTO payment_history (id, payment_id, action, performed_by, previous_status, new_status, notes) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [genId(), req.params.id, 'Payment completed', req.user.id, 'approved', 'paid', `Paid via ${payment_method}`]
    );
    pool.query('UPDATE milestones SET status=\'paid\' WHERE id=?', [result.rows[0].milestone_id]);
    res.json({ payment: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.getFinancialSummary = async (req, res) => {
  try {
    const { project_id } = req.query;
    let pFilter = '';
    const params = [];
    if (project_id) { params.push(project_id); pFilter = ' WHERE pay.project_id=?'; }
    const total = pool.query(`SELECT COALESCE(SUM(amount),0) as total FROM payments pay${pFilter}`, params);
    const paid = pool.query(`SELECT COALESCE(SUM(amount),0) as paid FROM payments pay${pFilter ? pFilter + ' AND' : ' WHERE'} status='paid'`, params);
    const pending = pool.query(`SELECT COALESCE(SUM(amount),0) as pending FROM payments pay${pFilter ? pFilter + ' AND' : ' WHERE'} status IN ('submitted','approved','processing')`, params);
    const overdue = pool.query(`SELECT COALESCE(SUM(amount),0) as overdue FROM payments pay${pFilter ? pFilter + ' AND' : ' WHERE'} status='overdue'`, params);
    const contractValue = pool.query(`SELECT COALESCE(SUM(contract_value),0) as total FROM purchase_orders po${project_id ? ' WHERE po.project_id=?' : ''}`, params);
    res.json({
      summary: {
        total_contract_value: parseFloat(contractValue.rows[0].total),
        total_payments: parseFloat(total.rows[0].total),
        total_paid: parseFloat(paid.rows[0].paid),
        total_pending: parseFloat(pending.rows[0].pending),
        total_overdue: parseFloat(overdue.rows[0].overdue),
        outstanding_balance: parseFloat(contractValue.rows[0].total) - parseFloat(paid.rows[0].paid)
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};
