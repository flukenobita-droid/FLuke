const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const { apiLimiter, authLimiter, paymentLimiter } = require('./middleware/rateLimiter');

const authRoutes = require('./routes/auth');
const projectRoutes = require('./routes/projects');
const poRoutes = require('./routes/purchaseOrders');
const milestoneRoutes = require('./routes/milestones');
const paymentRoutes = require('./routes/payments');
const boqRoutes = require('./routes/boq');
const workProgressRoutes = require('./routes/workProgress');
const reportRoutes = require('./routes/reports');
const subscriptionRoutes = require('./routes/subscription');
const { initSchedulers } = require('./services/scheduler');

const app = express();

// Security headers
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
}));

// CORS
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Body parsing
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Static files
const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
app.use('/uploads', express.static(uploadsDir));

// Serve frontend build
const buildDir = path.join(__dirname, '../../frontend/build');
if (fs.existsSync(buildDir)) {
  app.use(express.static(buildDir));
}

// Health check (no rate limit)
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
  });
});

// API Routes with rate limiting
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/projects', apiLimiter, projectRoutes);
app.use('/api/purchase-orders', apiLimiter, poRoutes);
app.use('/api/milestones', apiLimiter, milestoneRoutes);
app.use('/api/payments', paymentLimiter, paymentRoutes);
app.use('/api/boq', apiLimiter, boqRoutes);
app.use('/api/work', apiLimiter, workProgressRoutes);
app.use('/api/subscription', apiLimiter, subscriptionRoutes);
app.use('/api', apiLimiter, reportRoutes);

// Export endpoints (CSV/Excel)
app.get('/api/export/payments', apiLimiter, (req, res, next) => {
  // Forward to report controller
  const pool = require('./config/db');
  const { project_id } = req.query;
  try {
    let query = `SELECT pay.payment_number, m.title as milestone, u.first_name || ' ' || u.last_name as contractor,
      pay.amount, pay.tax_amount, pay.retention_amount, pay.net_amount, pay.status, pay.created_at, pay.paid_at
      FROM payments pay LEFT JOIN milestones m ON pay.milestone_id=m.id LEFT JOIN users u ON pay.contractor_id=u.id WHERE 1=1`;
    const params = [];
    if (project_id) { params.push(project_id); query += ' AND pay.project_id=?'; }
    query += ' ORDER BY pay.created_at DESC';
    const result = pool.query(query, params);

    // Generate CSV
    const headers = ['Payment #', 'Milestone', 'Contractor', 'Amount', 'Tax', 'Retention', 'Net Amount', 'Status', 'Created', 'Paid'];
    const rows = result.rows.map(r => [
      r.payment_number, r.milestone, r.contractor,
      r.amount, r.tax_amount, r.retention_amount, r.net_amount,
      r.status, r.created_at, r.paid_at || ''
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.map(v => `"${v}"`).join(','))].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=payments-${new Date().toISOString().split('T')[0]}.csv`);
    res.send(csv);
  } catch (err) {
    res.status(500).json({ error: 'Export failed' });
  }
});

app.get('/api/export/progress', apiLimiter, (req, res) => {
  const pool = require('./config/db');
  const { project_id } = req.query;
  try {
    let query = `SELECT m.title as milestone, m.phase, m.payment_percentage, m.payment_amount, m.status as milestone_status,
      m.progress_percentage, m.planned_start_date, m.planned_end_date,
      wp.progress_percentage as daily_progress, wp.report_date, wp.description as report_description,
      u.first_name || ' ' || u.last_name as reporter
      FROM milestones m LEFT JOIN work_progress wp ON m.id=wp.milestone_id
      LEFT JOIN users u ON wp.reporter_id=u.id WHERE 1=1`;
    const params = [];
    if (project_id) { params.push(project_id); query += ' AND m.project_id=?'; }
    query += ' ORDER BY m.sequence_order, wp.report_date';
    const result = pool.query(query, params);

    const headers = ['Milestone', 'Phase', 'Payment %', 'Amount', 'Status', 'Progress %', 'Start Date', 'End Date', 'Daily Progress', 'Report Date', 'Reporter'];
    const rows = result.rows.map(r => [
      r.milestone, r.phase, r.payment_percentage, r.payment_amount, r.milestone_status,
      r.progress_percentage, r.planned_start_date, r.planned_end_date,
      r.daily_progress, r.report_date, r.reporter
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.map(v => `"${v || ''}"`).join(','))].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=progress-${new Date().toISOString().split('T')[0]}.csv`);
    res.send(csv);
  } catch (err) {
    res.status(500).json({ error: 'Export failed' });
  }
});

// Serve frontend for all other routes (SPA support)
app.get('*', (req, res) => {
  const indexPath = path.join(buildDir, 'index.html');
  if (fs.existsSync(indexPath)) {
    res.sendFile(indexPath);
  } else {
    res.json({ message: 'ConTrack API Server', docs: '/api/health' });
  }
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('[ERROR]', err.message);
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON' });
  }
  res.status(500).json({ error: 'Internal server error' });
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully...');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down...');
  process.exit(0);
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🏗️  ConTrack Server running on port ${PORT}`);
  console.log(`   Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`   Health check: http://localhost:${PORT}/api/health\n`);

  // Initialize background schedulers
  if (process.env.NODE_ENV === 'production') {
    initSchedulers();
  }
});

module.exports = app;
