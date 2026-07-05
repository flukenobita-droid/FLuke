const pool = require('../config/db');

function genId() {
  return [...Array(32)].map(() => Math.floor(Math.random() * 16).toString(16)).join('');
}

exports.getProgressReports = async (req, res) => {
  try {
    const { milestone_id, project_id } = req.query;
    let query = `SELECT wp.*, u.first_name || ' ' || u.last_name as reporter_name,
      v.first_name || ' ' || v.last_name as verified_by_name, m.title as milestone_title
      FROM work_progress wp
      LEFT JOIN users u ON wp.reporter_id=u.id
      LEFT JOIN users v ON wp.verified_by=v.id
      LEFT JOIN milestones m ON wp.milestone_id=m.id WHERE 1=1`;
    const params = [];
    if (milestone_id) { params.push(milestone_id); query += ` AND wp.milestone_id=?`; }
    if (project_id) { params.push(project_id); query += ` AND wp.project_id=?`; }
    query += ' ORDER BY wp.report_date DESC';
    const result = pool.query(query, params);
    res.json({ progress_reports: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.submitProgress = async (req, res) => {
  try {
    const { milestone_id, project_id, report_date, progress_percentage, description, work_done, issues, weather, manpower_count, equipment_list, photo_urls, video_urls, latitude, longitude } = req.body;
    const id = genId();
    pool.query(
      `INSERT INTO work_progress (id, milestone_id, project_id, reporter_id, report_date, progress_percentage, description, work_done, issues, weather, manpower_count, equipment_list, photo_urls, video_urls, latitude, longitude)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, milestone_id, project_id, req.user.id, report_date || new Date().toISOString().split('T')[0], progress_percentage, description, work_done, issues, weather, manpower_count, equipment_list, JSON.stringify(photo_urls || []), JSON.stringify(video_urls || []), latitude, longitude]
    );
    if (progress_percentage) {
      pool.query('UPDATE milestones SET progress_percentage=MIN(?,100), status=CASE WHEN status=\'pending\' THEN \'in_progress\' ELSE status END, updated_at=datetime(\'now\') WHERE id=?', [progress_percentage, milestone_id]);
    }
    const result = pool.query('SELECT * FROM work_progress WHERE id=?', [id]);
    res.status(201).json({ progress: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.verifyProgress = async (req, res) => {
  try {
    const { verification_notes, status } = req.body;
    pool.query(
      `UPDATE work_progress SET verified_by=?, verified_at=datetime('now'), verification_notes=?, status=?
       WHERE id=?`,
      [req.user.id, verification_notes, status || 'verified', req.params.id]
    );
    const result = pool.query('SELECT * FROM work_progress WHERE id=?', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Progress report not found' });
    res.json({ progress: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.getInspections = async (req, res) => {
  try {
    const { project_id, milestone_id } = req.query;
    let query = `SELECT i.*, u.first_name || ' ' || u.last_name as inspector_name, m.title as milestone_title
      FROM inspections i
      LEFT JOIN users u ON i.inspector_id=u.id
      LEFT JOIN milestones m ON i.milestone_id=m.id WHERE 1=1`;
    const params = [];
    if (project_id) { params.push(project_id); query += ` AND i.project_id=?`; }
    if (milestone_id) { params.push(milestone_id); query += ` AND i.milestone_id=?`; }
    query += ' ORDER BY i.created_at DESC';
    const result = pool.query(query, params);
    res.json({ inspections: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.createInspection = async (req, res) => {
  try {
    const { milestone_id, project_id, scheduled_date, type, checklist } = req.body;
    const id = genId();
    pool.query(
      `INSERT INTO inspections (id, milestone_id, project_id, inspector_id, scheduled_date, type, checklist)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, milestone_id, project_id, req.user.id, scheduled_date, type || 'milestone_review', JSON.stringify(checklist || [])]
    );
    pool.query('UPDATE milestones SET status=\'under_review\' WHERE id=?', [milestone_id]);
    const result = pool.query('SELECT * FROM inspections WHERE id=?', [id]);
    res.status(201).json({ inspection: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.completeInspection = async (req, res) => {
  try {
    const { result: inspectionResult, score, comments, checklist } = req.body;
    pool.query(
      `UPDATE inspections SET result=?, score=?, comments=?, checklist=?, inspection_date=datetime('now'), status='completed', updated_at=datetime('now') WHERE id=?`,
      [inspectionResult, score, comments, JSON.stringify(checklist || []), req.params.id]
    );
    const result = pool.query('SELECT * FROM inspections WHERE id=?', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Inspection not found' });
    if (inspectionResult === 'approved') {
      pool.query('UPDATE milestones SET status=\'approved\', approved_by=?, approved_at=datetime(\'now\'), updated_at=datetime(\'now\') WHERE id=?', [req.user.id, result.rows[0].milestone_id]);
    } else if (inspectionResult === 'rejected') {
      pool.query('UPDATE milestones SET status=\'rejected\', rejection_reason=?, updated_at=datetime(\'now\') WHERE id=?', [comments, result.rows[0].milestone_id]);
    }
    res.json({ inspection: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};
