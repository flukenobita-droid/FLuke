const pool = require('../config/db');

function genId() {
  return [...Array(32)].map(() => Math.floor(Math.random() * 16).toString(16)).join('');
}

exports.getPOs = async (req, res) => {
  try {
    const { project_id, status } = req.query;
    let query = `SELECT po.*, p.name as project_name, u.first_name || ' ' || u.last_name as contractor_name,
      c.first_name || ' ' || c.last_name as created_by_name
      FROM purchase_orders po
      LEFT JOIN projects p ON po.project_id=p.id
      LEFT JOIN users u ON po.contractor_id=u.id
      LEFT JOIN users c ON po.created_by=c.id WHERE 1=1`;
    const params = [];
    if (project_id) { params.push(project_id); query += ` AND po.project_id=?`; }
    if (status) { params.push(status); query += ` AND po.status=?`; }
    query += ' ORDER BY po.created_at DESC';
    const result = pool.query(query, params);
    res.json({ purchase_orders: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.getPO = async (req, res) => {
  try {
    const result = pool.query(
      `SELECT po.*, p.name as project_name, u.first_name || ' ' || u.last_name as contractor_name,
       c.first_name || ' ' || c.last_name as created_by_name,
       a.first_name || ' ' || a.last_name as approved_by_name
       FROM purchase_orders po
       LEFT JOIN projects p ON po.project_id=p.id
       LEFT JOIN users u ON po.contractor_id=u.id
       LEFT JOIN users c ON po.created_by=c.id
       LEFT JOIN users a ON po.approved_by=a.id
       WHERE po.id=?`, [req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'PO not found' });
    res.json({ purchase_order: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.createPO = async (req, res) => {
  try {
    const { project_id, contractor_id, title, description, contract_value, tax_rate, retention_rate, payment_terms } = req.body;
    const count = pool.query('SELECT COUNT(*) as c FROM purchase_orders');
    const poNumber = `PO-${new Date().getFullYear()}-${String(count.rows[0].c + 1).padStart(3, '0')}`;
    const id = genId();
    pool.query(
      `INSERT INTO purchase_orders (id, po_number, project_id, contractor_id, title, description, contract_value, tax_rate, retention_rate, payment_terms, status, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?)`,
      [id, poNumber, project_id, contractor_id, title, description, contract_value, tax_rate || 0, retention_rate || 0, payment_terms, req.user.id]
    );
    const result = pool.query('SELECT * FROM purchase_orders WHERE id=?', [id]);
    res.status(201).json({ purchase_order: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.updatePO = async (req, res) => {
  try {
    const { title, description, contract_value, tax_rate, retention_rate, payment_terms, status } = req.body;
    pool.query(
      `UPDATE purchase_orders SET title=COALESCE(?,title), description=COALESCE(?,description), contract_value=COALESCE(?,contract_value),
       tax_rate=COALESCE(?,tax_rate), retention_rate=COALESCE(?,retention_rate), payment_terms=COALESCE(?,payment_terms),
       status=COALESCE(?,status), updated_at=datetime('now') WHERE id=?`,
      [title, description, contract_value, tax_rate, retention_rate, payment_terms, status, req.params.id]
    );
    if (status === 'approved') {
      pool.query('UPDATE purchase_orders SET approved_by=?, approved_at=datetime("now") WHERE id=?', [req.user.id, req.params.id]);
    }
    const result = pool.query('SELECT * FROM purchase_orders WHERE id=?', [req.params.id]);
    res.json({ purchase_order: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.signPO = async (req, res) => {
  try {
    const { signatory } = req.body;
    if (signatory === 'owner') {
      pool.query('UPDATE purchase_orders SET signed_by_owner=1 WHERE id=?', [req.params.id]);
    } else if (signatory === 'contractor') {
      pool.query('UPDATE purchase_orders SET signed_by_contractor=1 WHERE id=?', [req.params.id]);
    }
    pool.query('UPDATE purchase_orders SET signed_at=datetime("now"), updated_at=datetime("now") WHERE id=?', [req.params.id]);
    const result = pool.query('SELECT * FROM purchase_orders WHERE id=?', [req.params.id]);
    res.json({ purchase_order: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};
