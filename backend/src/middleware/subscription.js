const pool = require('../config/db');

// Middleware to check if user can create project (within limits)
const checkProjectLimit = async (req, res, next) => {
  try {
    const result = pool.query(
      `SELECT s.*, p.max_projects FROM subscriptions s LEFT JOIN plans p ON s.plan_id=p.id
       WHERE s.user_id=? AND s.status IN ('active','trial') ORDER BY s.created_at DESC LIMIT 1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      // No subscription = free trial with 3 projects
      const count = pool.query('SELECT COUNT(*) as count FROM projects WHERE owner_id=?', [req.user.id]);
      if (parseInt(count.rows[0].count) >= 3) {
        return res.status(403).json({
          error: 'Project limit reached',
          message: 'You have reached the free trial limit of 3 projects. Upgrade to Premium for unlimited projects.',
          upgrade_required: true
        });
      }
      return next();
    }

    const sub = result.rows[0];
    const maxProjects = sub.max_projects;

    // -1 means unlimited
    if (maxProjects === -1 || maxProjects === null) return next();

    const count = pool.query('SELECT COUNT(*) as count FROM projects WHERE owner_id=?', [req.user.id]);
    if (parseInt(count.rows[0].count) >= maxProjects) {
      return res.status(403).json({
        error: 'Project limit reached',
        message: `You have reached the limit of ${maxProjects} projects. Upgrade to Premium for unlimited projects.`,
        upgrade_required: true
      });
    }

    next();
  } catch (err) {
    console.error(err);
    next(); // Allow on error
  }
};

// Middleware to check if user has a specific premium feature
const requireFeature = (featureKey) => {
  return async (req, res, next) => {
    try {
      const result = pool.query(
        `SELECT s.plan_id, p.features FROM subscriptions s LEFT JOIN plans p ON s.plan_id=p.id
         WHERE s.user_id=? AND s.status IN ('active','trial') ORDER BY s.created_at DESC LIMIT 1`,
        [req.user.id]
      );

      if (result.rows.length === 0) {
        return res.status(403).json({
          error: 'Premium feature required',
          message: `This feature requires a Premium subscription.`,
          feature_required: featureKey,
          upgrade_required: true
        });
      }

      const sub = result.rows[0];
      const features = JSON.parse(sub.features || '[]');

      if (!features.includes(featureKey)) {
        return res.status(403).json({
          error: 'Premium feature required',
          message: `This feature requires a Premium subscription.`,
          feature_required: featureKey,
          upgrade_required: true
        });
      }

      next();
    } catch (err) {
      console.error(err);
      next(); // Allow on error
    }
  };
};

// Helper to check feature in code (not middleware)
const hasFeature = (userId, featureKey) => {
  try {
    const result = pool.query(
      `SELECT s.plan_id, p.features FROM subscriptions s LEFT JOIN plans p ON s.plan_id=p.id
       WHERE s.user_id=? AND s.status IN ('active','trial') ORDER BY s.created_at DESC LIMIT 1`,
      [userId]
    );

    if (result.rows.length === 0) return false;

    const features = JSON.parse(result.rows[0].features || '[]');
    return features.includes(featureKey);
  } catch (err) {
    return false;
  }
};

// Helper to check if user is premium
const isPremium = (userId) => {
  try {
    const result = pool.query(
      `SELECT plan_id FROM subscriptions WHERE user_id=? AND status='active' AND plan_id != 'free' ORDER BY created_at DESC LIMIT 1`,
      [userId]
    );
    return result.rows.length > 0;
  } catch (err) {
    return false;
  }
};

module.exports = { checkProjectLimit, requireFeature, hasFeature, isPremium };
