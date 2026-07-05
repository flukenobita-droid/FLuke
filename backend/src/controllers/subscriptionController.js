const pool = require('../config/db');

function genId() {
  return [...Array(32)].map(() => Math.floor(Math.random() * 16).toString(16)).join('');
}

// Get all plans
exports.getPlans = async (req, res) => {
  try {
    const result = pool.query('SELECT * FROM plans WHERE is_active=1 ORDER BY price_monthly ASC');
    res.json({ plans: result.rows.map(p => ({ ...p, features: JSON.parse(p.features || '[]') })) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

// Get current user's subscription
exports.getMySubscription = async (req, res) => {
  try {
    const result = pool.query(
      `SELECT s.*, p.name as plan_name, p.name_th as plan_name_th, p.price_monthly, p.price_yearly, p.features
       FROM subscriptions s LEFT JOIN plans p ON s.plan_id=p.id
       WHERE s.user_id=? ORDER BY s.created_at DESC LIMIT 1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      // Create free trial subscription
      const subId = genId();
      pool.query(
        `INSERT INTO subscriptions (id, user_id, plan_id, status, billing_cycle, start_date, trial_projects_used, trial_projects_limit)
         VALUES (?, ?, 'free', 'trial', 'free', date('now'), 0, 3)`,
        [subId, req.user.id]
      );
      const sub = pool.query('SELECT * FROM subscriptions WHERE id=?', [subId]).rows[0];
      return res.json({ subscription: { ...sub, plan_name: 'Free Trial', plan_name_th: 'ทดลองใช้ฟรี', features: [] } });
    }

    const sub = result.rows[0];
    res.json({
      subscription: {
        ...sub,
        features: JSON.parse(sub.features || '[]')
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

// Get subscription status for current user
exports.getSubscriptionStatus = async (req, res) => {
  try {
    const result = pool.query(
      `SELECT s.*, p.name as plan_name, p.features, p.max_projects, p.max_users
       FROM subscriptions s LEFT JOIN plans p ON s.plan_id=p.id
       WHERE s.user_id=? AND s.status IN ('active','trial') ORDER BY s.created_at DESC LIMIT 1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.json({
        is_premium: false,
        is_trial: true,
        plan: 'free',
        features: [],
        max_projects: 3,
        projects_used: 0,
        can_create_project: true
      });
    }

    const sub = result.rows[0];
    const features = JSON.parse(sub.features || '[]');
    const isPremium = sub.plan_id !== 'free' && sub.status === 'active';
    const isTrial = sub.status === 'trial' || sub.plan_id === 'free';

    // Count projects used
    const projectCount = pool.query('SELECT COUNT(*) as count FROM projects WHERE owner_id=?', [req.user.id]);
    const projectsUsed = parseInt(projectCount.rows[0].count);
    const maxProjects = sub.max_projects === -1 ? Infinity : sub.max_projects;
    const canCreate = isPremium || projectsUsed < maxProjects;

    res.json({
      is_premium: isPremium,
      is_trial: isTrial,
      plan: sub.plan_id,
      plan_name: sub.plan_name,
      features,
      max_projects: maxProjects === Infinity ? -1 : maxProjects,
      projects_used: projectsUsed,
      can_create_project: canCreate,
      end_date: sub.end_date,
      billing_cycle: sub.billing_cycle
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

// Subscribe to a plan
exports.subscribe = async (req, res) => {
  try {
    const { plan_id, billing_cycle, payment_method, payment_reference } = req.body;

    const plan = pool.query('SELECT * FROM plans WHERE id=?', [plan_id]);
    if (plan.rows.length === 0) return res.status(404).json({ error: 'Plan not found' });

    const planData = plan.rows[0];
    const amount = billing_cycle === 'yearly' ? planData.price_yearly : planData.price_monthly;

    // Deactivate old subscription
    pool.query("UPDATE subscriptions SET status='cancelled', updated_at=datetime('now') WHERE user_id=? AND status IN ('active','trial')", [req.user.id]);

    // Create new subscription
    const subId = genId();
    const startDate = new Date().toISOString().split('T')[0];
    const endDate = billing_cycle === 'yearly'
      ? new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
      : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    pool.query(
      `INSERT INTO subscriptions (id, user_id, plan_id, status, billing_cycle, start_date, end_date, auto_renew)
       VALUES (?, ?, ?, 'active', ?, ?, ?, 1)`,
      [subId, req.user.id, plan_id, billing_cycle, startDate, endDate]
    );

    // Create payment record
    const paymentId = genId();
    const invoiceNum = `INV-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;
    pool.query(
      `INSERT INTO subscription_payments (id, subscription_id, user_id, amount, payment_method, payment_reference, status, billing_period, invoice_number, paid_at)
       VALUES (?, ?, ?, ?, ?, ?, 'completed', ?, ?, datetime('now'))`,
      [paymentId, subId, req.user.id, amount, payment_method, payment_reference, billing_cycle, invoiceNum]
    );

    const result = pool.query(
      `SELECT s.*, p.name as plan_name, p.features FROM subscriptions s LEFT JOIN plans p ON s.plan_id=p.id WHERE s.id=?`,
      [subId]
    );

    res.json({
      subscription: { ...result.rows[0], features: JSON.parse(result.rows[0].features || '[]') },
      payment: pool.query('SELECT * FROM subscription_payments WHERE id=?', [paymentId]).rows[0]
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

// Cancel subscription
exports.cancelSubscription = async (req, res) => {
  try {
    pool.query("UPDATE subscriptions SET status='cancelled', auto_renew=0, updated_at=datetime('now') WHERE user_id=? AND status='active'", [req.user.id]);
    res.json({ message: 'Subscription cancelled' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

// Check if user has a specific feature
exports.checkFeature = async (req, res) => {
  try {
    const { feature } = req.query;
    const result = pool.query(
      `SELECT s.*, p.features FROM subscriptions s LEFT JOIN plans p ON s.plan_id=p.id
       WHERE s.user_id=? AND s.status IN ('active','trial') ORDER BY s.created_at DESC LIMIT 1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.json({ has_feature: false, plan: 'free' });
    }

    const sub = result.rows[0];
    const features = JSON.parse(sub.features || '[]');
    res.json({
      has_feature: features.includes(feature),
      plan: sub.plan_id,
      is_premium: sub.plan_id !== 'free'
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

// Get payment history
exports.getPaymentHistory = async (req, res) => {
  try {
    const result = pool.query(
      `SELECT sp.*, p.name as plan_name FROM subscription_payments sp
       LEFT JOIN subscriptions s ON sp.subscription_id=s.id
       LEFT JOIN plans p ON s.plan_id=p.id
       WHERE sp.user_id=? ORDER BY sp.created_at DESC`,
      [req.user.id]
    );
    res.json({ payments: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};
