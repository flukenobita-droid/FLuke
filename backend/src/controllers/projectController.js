const pool = require('../config/db');

function genId() {
  return [...Array(32)].map(() => Math.floor(Math.random() * 16).toString(16)).join('');
}

exports.getProjects = async (req, res) => {
  try {
    let query, params;
    if (req.user.role === 'owner' || req.user.role === 'project_manager' || req.user.role === 'finance') {
      query = `SELECT p.*, 
        (SELECT COUNT(*) FROM milestones WHERE project_id=p.id) as milestone_count,
        (SELECT COALESCE(SUM(amount),0) FROM payments WHERE project_id=p.id AND status='paid') as total_paid,
        (SELECT COALESCE(SUM(net_amount),0) FROM payments WHERE project_id=p.id AND status IN ('pending','submitted','approved','processing')) as pending_payments,
        u.first_name || ' ' || u.last_name as owner_name,
        pm.first_name || ' ' || pm.last_name as pm_name
        FROM projects p
        LEFT JOIN users u ON p.owner_id=u.id
        LEFT JOIN users pm ON p.project_manager_id=pm.id
        ORDER BY p.created_at DESC`;
      params = [];
    } else {
      query = `SELECT p.*,
        (SELECT COUNT(*) FROM milestones WHERE project_id=p.id) as milestone_count,
        (SELECT COALESCE(SUM(amount),0) FROM payments WHERE project_id=p.id AND status='paid') as total_paid,
        u.first_name || ' ' || u.last_name as owner_name,
        pm.first_name || ' ' || pm.last_name as pm_name
        FROM projects p
        LEFT JOIN users u ON p.owner_id=u.id
        LEFT JOIN users pm ON p.project_manager_id=pm.id
        INNER JOIN project_members pm2 ON p.id=pm2.project_id AND pm2.user_id=?
        ORDER BY p.created_at DESC`;
      params = [req.user.id];
    }
    const result = pool.query(query, params);
    res.json({ projects: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.getProject = async (req, res) => {
  try {
    const result = pool.query(
      `SELECT p.*, u.first_name || ' ' || u.last_name as owner_name,
       pm.first_name || ' ' || pm.last_name as pm_name
       FROM projects p
       LEFT JOIN users u ON p.owner_id=u.id
       LEFT JOIN users pm ON p.project_manager_id=pm.id
       WHERE p.id=?`, [req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Project not found' });
    const project = result.rows[0];
    const members = pool.query(
      `SELECT pm.*, u.first_name, u.last_name, u.email, u.role as user_role, u.company
       FROM project_members pm JOIN users u ON pm.user_id=u.id WHERE pm.project_id=?`, [req.params.id]
    );
    project.members = members.rows;
    res.json({ project });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.createProject = async (req, res) => {
  try {
    const { name, description, location, start_date, end_date, estimated_budget } = req.body;
    const id = genId();
    pool.query(
      `INSERT INTO projects (id, name, description, location, start_date, end_date, estimated_budget, owner_id, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'planning')`,
      [id, name, description, location, start_date, end_date, estimated_budget, req.user.id]
    );
    pool.query('INSERT INTO project_members (id, project_id, user_id, role) VALUES (?, ?, ?, ?)', [genId(), id, req.user.id, 'owner']);
    const project = pool.query('SELECT * FROM projects WHERE id=?', [id]).rows[0];
    res.status(201).json({ project });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.updateProject = async (req, res) => {
  try {
    const { name, description, location, start_date, end_date, estimated_budget, status } = req.body;
    pool.query(
      `UPDATE projects SET name=COALESCE(?,name), description=COALESCE(?,description), location=COALESCE(?,location),
       start_date=COALESCE(?,start_date), end_date=COALESCE(?,end_date), estimated_budget=COALESCE(?,estimated_budget),
       status=COALESCE(?,status), updated_at=datetime('now') WHERE id=?`,
      [name, description, location, start_date, end_date, estimated_budget, status, req.params.id]
    );
    const result = pool.query('SELECT * FROM projects WHERE id=?', [req.params.id]);
    res.json({ project: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.addMember = async (req, res) => {
  try {
    const { user_id, role } = req.body;
    pool.query('INSERT OR IGNORE INTO project_members (id, project_id, user_id, role) VALUES (?, ?, ?, ?)', [genId(), req.params.id, user_id, role]);
    res.json({ message: 'Member added' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};
