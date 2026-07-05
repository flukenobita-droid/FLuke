const pool = require('../config/db');

exports.getMessages = async (req, res) => {
  try {
    const { project_id, milestone_id } = req.query;
    let query = `SELECT m.*, u.first_name || ' ' || u.last_name as sender_name, u.role as sender_role
      FROM messages m LEFT JOIN users u ON m.sender_id=u.id WHERE 1=1`;
    const params = [];
    if (project_id) { params.push(project_id); query += ` AND m.project_id=?`; }
    if (milestone_id) { params.push(milestone_id); query += ` AND m.milestone_id=?`; }
    query += ' ORDER BY m.created_at ASC';
    const result = pool.query(query, params);
    res.json({ messages: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.sendMessage = async (req, res) => {
  try {
    const { project_id, milestone_id, content, file_url, file_name } = req.body;
    const id = [...Array(32)].map(() => Math.floor(Math.random() * 16).toString(16)).join('');
    pool.query(
      `INSERT INTO messages (id, project_id, milestone_id, sender_id, content, file_url, file_name)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, project_id, milestone_id || null, req.user.id, content, file_url || null, file_name || null]
    );
    const result = pool.query('SELECT * FROM messages WHERE id=?', [id]);
    res.status(201).json({ message: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.markAsRead = async (req, res) => {
  try {
    pool.query('UPDATE messages SET is_read=1 WHERE project_id=? AND sender_id != ?', [req.params.projectId, req.user.id]);
    res.json({ message: 'Marked as read' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.getNotifications = async (req, res) => {
  try {
    const result = pool.query(
      'SELECT * FROM notifications WHERE user_id=? ORDER BY created_at DESC LIMIT 50', [req.user.id]
    );
    res.json({ notifications: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.markNotificationRead = async (req, res) => {
  try {
    pool.query('UPDATE notifications SET is_read=1 WHERE id=? AND user_id=?', [req.params.id, req.user.id]);
    res.json({ message: 'Marked as read' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.markAllNotificationsRead = async (req, res) => {
  try {
    pool.query('UPDATE notifications SET is_read=1 WHERE user_id=?', [req.user.id]);
    res.json({ message: 'All marked as read' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.getDashboardStats = async (req, res) => {
  try {
    const userId = req.user.id;
    const projects = pool.query("SELECT COUNT(*) as count FROM projects WHERE status='active'");
    const milestones = pool.query("SELECT COUNT(*) as count FROM milestones WHERE status IN ('in_progress','inspection_requested','under_review')");
    const pendingPayments = pool.query("SELECT COUNT(*) as count, COALESCE(SUM(net_amount),0) as total FROM payments WHERE status IN ('submitted','pending')");
    const overduePayments = pool.query("SELECT COUNT(*) as count, COALESCE(SUM(net_amount),0) as total FROM payments WHERE status='overdue' OR (status IN ('submitted','pending') AND due_date < date('now'))");
    const totalPaid = pool.query("SELECT COALESCE(SUM(amount),0) as total FROM payments WHERE status='paid'");
    const notifications = pool.query('SELECT COUNT(*) as count FROM notifications WHERE user_id=? AND is_read=0', [userId]);
    const recentActivity = pool.query(
      'SELECT * FROM audit_trail ORDER BY created_at DESC LIMIT 10'
    );
    res.json({
      stats: {
        active_projects: parseInt(projects.rows[0].count),
        active_milestones: parseInt(milestones.rows[0].count),
        pending_payments: parseInt(pendingPayments.rows[0].count),
        pending_payment_amount: parseFloat(pendingPayments.rows[0].total),
        overdue_payments: parseInt(overduePayments.rows[0].count),
        overdue_amount: parseFloat(overduePayments.rows[0].total),
        total_paid: parseFloat(totalPaid.rows[0].total),
        unread_notifications: parseInt(notifications.rows[0].count)
      },
      recent_activity: recentActivity.rows
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.getReports = async (req, res) => {
  try {
    const { type, project_id } = req.query;
    if (type === 'progress') {
      const milestones = pool.query(
        'SELECT m.*, p.name as project_name FROM milestones m LEFT JOIN projects p ON m.project_id=p.id WHERE m.project_id=? ORDER BY m.sequence_order', [project_id]
      );
      return res.json({ report: milestones.rows });
    }
    if (type === 'payment') {
      const payments = pool.query(
        `SELECT pay.*, m.title as milestone_title, p.name as project_name
         FROM payments pay LEFT JOIN milestones m ON pay.milestone_id=m.id LEFT JOIN projects p ON pay.project_id=p.id
         WHERE pay.project_id=? ORDER BY pay.created_at`, [project_id]
      );
      return res.json({ report: payments.rows });
    }
    if (type === 'cashflow') {
      const monthly = pool.query(
        `SELECT strftime('%Y-%m', paid_at) as month, SUM(amount) as amount
         FROM payments WHERE project_id=? AND status='paid' AND paid_at IS NOT NULL
         GROUP BY strftime('%Y-%m', paid_at) ORDER BY month`, [project_id]
      );
      return res.json({ report: monthly.rows });
    }
    res.json({ report: [] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.getAuditTrail = async (req, res) => {
  try {
    const { entity_type, entity_id, user_id } = req.query;
    let query = "SELECT at.*, u.first_name || ' ' || u.last_name as user_name FROM audit_trail at LEFT JOIN users u ON at.user_id=u.id WHERE 1=1";
    const params = [];
    if (entity_type) { params.push(entity_type); query += ` AND at.entity_type=?`; }
    if (entity_id) { params.push(entity_id); query += ` AND at.entity_id=?`; }
    if (user_id) { params.push(user_id); query += ` AND at.user_id=?`; }
    query += ' ORDER BY at.created_at DESC LIMIT 200';
    const result = pool.query(query, params);
    res.json({ audit_trail: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};
