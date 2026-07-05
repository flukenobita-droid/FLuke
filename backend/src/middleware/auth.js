const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const auth = async (req, res, next) => {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    const token = header.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const result = pool.query('SELECT id, email, first_name, last_name, role, company, is_active FROM users WHERE id = ?', [decoded.id]);
    if (result.rows.length === 0 || !result.rows[0].is_active) {
      return res.status(401).json({ error: 'User not found or inactive' });
    }
    req.user = result.rows[0];
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    next();
  };
};

const auditLog = async (req, res, next) => {
  const originalJson = res.json.bind(res);
  res.json = function(data) {
    if (req.method !== 'GET' && data && !data.error) {
      try {
        pool.query(
          "INSERT INTO audit_trail (id, user_id, user_email, action, entity_type, entity_id, new_value, ip_address) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
          [
            [...Array(32)].map(() => Math.floor(Math.random() * 16).toString(16)).join(''),
            req.user?.id, req.user?.email, `${req.method} ${req.originalUrl}`,
            req.baseUrl.split('/').pop(), req.params.id || null,
            JSON.stringify(data), req.ip
          ]
        );
      } catch (e) { /* ignore audit errors */ }
    }
    return originalJson(data);
  };
  next();
};

module.exports = { auth, authorize, auditLog };
