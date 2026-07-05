const cron = require('node-cron');
const pool = require('../config/db');
const backup = require('../../scripts/backup');

function initSchedulers() {
  // Daily backup at 2:00 AM
  cron.schedule('0 2 * * *', () => {
    console.log('[CRON] Running daily backup...');
    backup();
  });

  // Check for overdue payments every hour
  cron.schedule('0 * * * *', () => {
    console.log('[CRON] Checking overdue payments...');
    try {
      pool.query(`
        UPDATE payments SET status='overdue', updated_at=datetime('now')
        WHERE status IN ('submitted','pending') AND due_date < date('now')
      `);
    } catch (err) {
      console.error('[CRON] Overdue check failed:', err.message);
    }
  });

  // Auto-notify milestone deadlines (daily at 9:00 AM)
  cron.schedule('0 9 * * *', () => {
    console.log('[CRON] Checking milestone deadlines...');
    try {
      const upcoming = pool.query(`
        SELECT m.*, p.name as project_name
        FROM milestones m JOIN projects p ON m.project_id=p.id
        WHERE m.status IN ('in_progress','pending')
        AND m.planned_end_date BETWEEN date('now') AND date('now', '+7 days')
      `);

      for (const milestone of upcoming.rows) {
        // Create notification for project members
        const members = pool.query('SELECT user_id FROM project_members WHERE project_id=?', [milestone.project_id]);
        for (const member of members.rows) {
          pool.query(`
            INSERT INTO notifications (id, user_id, title, message, type, reference_id, reference_type)
            VALUES (?, ?, ?, ?, 'deadline_warning', ?, 'milestone')
          `, [
            [...Array(32)].map(() => Math.floor(Math.random() * 16).toString(16)).join(''),
            member.user_id,
            'Deadline Approaching',
            `Milestone "${milestone.title}" in ${milestone.project_name} is due on ${milestone.planned_end_date}`,
            milestone.id
          ]);
        }
      }
      console.log(`[CRON] Sent ${upcoming.rows.length} deadline notifications`);
    } catch (err) {
      console.error('[CRON] Deadline check failed:', err.message);
    }
  });

  console.log('[CRON] Schedulers initialized');
}

module.exports = { initSchedulers };
