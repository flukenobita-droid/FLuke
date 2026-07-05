const pool = require('../config/db');

function genId() {
  return [...Array(32)].map(() => Math.floor(Math.random() * 16).toString(16)).join('');
}

exports.getBOQItems = async (req, res) => {
  try {
    const { project_id } = req.query;
    const result = pool.query(
      'SELECT * FROM boq_items WHERE project_id=? ORDER BY item_number', [project_id]
    );
    res.json({ boq_items: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.createBOQItem = async (req, res) => {
  try {
    const { project_id, item_number, description, unit, quantity, unit_price, category } = req.body;
    const total_price = (quantity || 0) * (unit_price || 0);
    const id = genId();
    pool.query(
      `INSERT INTO boq_items (id, project_id, item_number, description, unit, quantity, unit_price, total_price, category)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, project_id, item_number, description, unit, quantity, unit_price, total_price, category]
    );
    const result = pool.query('SELECT * FROM boq_items WHERE id=?', [id]);
    res.status(201).json({ boq_item: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.updateBOQItem = async (req, res) => {
  try {
    const { description, unit, quantity, unit_price, category } = req.body;
    const total_price = (quantity || 0) * (unit_price || 0);
    pool.query(
      `UPDATE boq_items SET description=COALESCE(?,description), unit=COALESCE(?,unit),
       quantity=COALESCE(?,quantity), unit_price=COALESCE(?,unit_price),
       total_price=?, category=COALESCE(?,category) WHERE id=?`,
      [description, unit, quantity, unit_price, total_price, category, req.params.id]
    );
    const result = pool.query('SELECT * FROM boq_items WHERE id=?', [req.params.id]);
    res.json({ boq_item: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.deleteBOQItem = async (req, res) => {
  try {
    pool.query('DELETE FROM boq_items WHERE id=?', [req.params.id]);
    res.json({ message: 'Deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.getDrawings = async (req, res) => {
  try {
    const { project_id } = req.query;
    const result = pool.query(
      `SELECT d.*, u.first_name || ' ' || u.last_name as uploaded_by_name
       FROM drawings d LEFT JOIN users u ON d.uploaded_by=u.id
       WHERE d.project_id=? ORDER BY d.created_at DESC`, [project_id]
    );
    res.json({ drawings: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.uploadDrawing = async (req, res) => {
  try {
    const { project_id, title, drawing_number, revision, notes } = req.body;
    const file_url = req.file ? `/uploads/${req.file.filename}` : null;
    const id = genId();
    pool.query(
      `INSERT INTO drawings (id, project_id, title, drawing_number, revision, file_url, file_size, uploaded_by, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, project_id, title, drawing_number, revision, file_url, req.file?.size, req.user.id, notes]
    );
    const result = pool.query('SELECT * FROM drawings WHERE id=?', [id]);
    res.status(201).json({ drawing: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};
