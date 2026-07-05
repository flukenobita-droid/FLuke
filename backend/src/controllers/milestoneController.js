const pool = require('../config/db');

function genId() {
  return [...Array(32)].map(() => Math.floor(Math.random() * 16).toString(16)).join('');
}

exports.getMilestones = async (req, res) => {
  try {
    const { project_id } = req.query;
    let query = `SELECT m.*, u.first_name || ' ' || u.last_name as submitted_by_name,
      a.first_name || ' ' || a.last_name as approved_by_name
      FROM milestones m
      LEFT JOIN users u ON m.submitted_by=u.id
      LEFT JOIN users a ON m.approved_by=a.id WHERE 1=1`;
    const params = [];
    if (project_id) { params.push(project_id); query += ` AND m.project_id=?`; }
    query += ' ORDER BY m.sequence_order ASC';
    const result = pool.query(query, params);
    res.json({ milestones: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.getMilestone = async (req, res) => {
  try {
    const result = pool.query(
      `SELECT m.*, u.first_name || ' ' || u.last_name as submitted_by_name,
       a.first_name || ' ' || a.last_name as approved_by_name
       FROM milestones m
       LEFT JOIN users u ON m.submitted_by=u.id
       LEFT JOIN users a ON m.approved_by=a.id
       WHERE m.id=?`, [req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Milestone not found' });
    const milestone = result.rows[0];
    const progress = pool.query(
      `SELECT wp.*, u.first_name || ' ' || u.last_name as reporter_name
       FROM work_progress wp LEFT JOIN users u ON wp.reporter_id=u.id
       WHERE wp.milestone_id=? ORDER BY wp.report_date DESC`, [req.params.id]
    );
    milestone.progress_reports = progress.rows;
    const inspections = pool.query(
      `SELECT i.*, u.first_name || ' ' || u.last_name as inspector_name
       FROM inspections i LEFT JOIN users u ON i.inspector_id=u.id
       WHERE i.milestone_id=? ORDER BY i.created_at DESC`, [req.params.id]
    );
    milestone.inspections = inspections.rows;
    res.json({ milestone });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.createMilestone = async (req, res) => {
  try {
    const { project_id, po_id, title, description, phase, sequence_order, payment_percentage, payment_amount, planned_start_date, planned_end_date } = req.body;
    const id = genId();
    pool.query(
      `INSERT INTO milestones (id, project_id, po_id, title, description, phase, sequence_order, payment_percentage, payment_amount, planned_start_date, planned_end_date, submitted_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, project_id, po_id, title, description, phase, sequence_order || 0, payment_percentage, payment_amount, planned_start_date, planned_end_date, req.user.id]
    );
    const result = pool.query('SELECT * FROM milestones WHERE id=?', [id]);
    res.status(201).json({ milestone: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.updateMilestone = async (req, res) => {
  try {
    const { title, description, phase, payment_percentage, payment_amount, planned_start_date, planned_end_date, status, progress_percentage } = req.body;
    pool.query(
      `UPDATE milestones SET title=COALESCE(?,title), description=COALESCE(?,description), phase=COALESCE(?,phase),
       payment_percentage=COALESCE(?,payment_percentage), payment_amount=COALESCE(?,payment_amount),
       planned_start_date=COALESCE(?,planned_start_date), planned_end_date=COALESCE(?,planned_end_date),
       status=COALESCE(?,status), progress_percentage=COALESCE(?,progress_percentage), updated_at=datetime('now')
       WHERE id=?`,
      [title, description, phase, payment_percentage, payment_amount, planned_start_date, planned_end_date, status, progress_percentage, req.params.id]
    );
    const result = pool.query('SELECT * FROM milestones WHERE id=?', [req.params.id]);
    res.json({ milestone: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.submitForInspection = async (req, res) => {
  try {
    pool.query(
      `UPDATE milestones SET status='inspection_requested', submitted_by=?, submitted_at=datetime('now'), updated_at=datetime('now') WHERE id=? AND status='in_progress'`,
      [req.user.id, req.params.id]
    );
    const result = pool.query('SELECT * FROM milestones WHERE id=?', [req.params.id]);
    if (result.rows.length === 0) return res.status(400).json({ error: 'Milestone cannot be submitted' });
    const milestone = result.rows[0];
    pool.query(
      'INSERT INTO notifications (id, user_id, title, message, type, reference_id, reference_type) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [genId(), null, 'Inspection Requested', `Milestone "${milestone.title}" has been submitted for inspection`, 'inspection_request', milestone.id, 'milestone']
    );
    res.json({ milestone: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.reviewMilestone = async (req, res) => {
  try {
    const { status, rejection_reason } = req.body;
    if (!['approved', 'rejected'].includes(status)) return res.status(400).json({ error: 'Invalid status' });
    if (status === 'approved') {
      pool.query(
        `UPDATE milestones SET status='approved', approved_by=?, approved_at=datetime('now'), actual_end_date=date('now'), updated_at=datetime('now') WHERE id=? AND status IN ('inspection_requested','under_review')`,
        [req.user.id, req.params.id]
      );
    } else {
      pool.query(
        `UPDATE milestones SET status='rejected', rejection_reason=?, updated_at=datetime('now') WHERE id=? AND status IN ('inspection_requested','under_review')`,
        [rejection_reason, req.params.id]
      );
    }
    const result = pool.query('SELECT * FROM milestones WHERE id=?', [req.params.id]);
    if (result.rows.length === 0) return res.status(400).json({ error: 'Milestone cannot be reviewed' });
    res.json({ milestone: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};
