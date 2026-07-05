const { body, param, query, validationResult } = require('express-validator');

const handleValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: 'Validation failed', details: errors.array().map(e => e.msg) });
  }
  next();
};

const validate = {
  login: [
    body('email').isEmail().withMessage('Valid email required'),
    body('password').isLength({ min: 4 }).withMessage('Password must be at least 4 characters'),
    handleValidation,
  ],
  register: [
    body('email').isEmail().withMessage('Valid email required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('first_name').trim().notEmpty().withMessage('First name required'),
    body('last_name').trim().notEmpty().withMessage('Last name required'),
    body('role').isIn(['owner', 'contractor', 'engineer', 'project_manager', 'finance']).withMessage('Invalid role'),
    handleValidation,
  ],
  createProject: [
    body('name').trim().notEmpty().withMessage('Project name required'),
    handleValidation,
  ],
  createPO: [
    body('project_id').notEmpty().withMessage('Project required'),
    body('title').trim().notEmpty().withMessage('Title required'),
    body('contract_value').isFloat({ min: 0 }).withMessage('Valid contract value required'),
    handleValidation,
  ],
  createMilestone: [
    body('project_id').notEmpty().withMessage('Project required'),
    body('title').trim().notEmpty().withMessage('Title required'),
    handleValidation,
  ],
  createPayment: [
    body('milestone_id').notEmpty().withMessage('Milestone required'),
    handleValidation,
  ],
  submitProgress: [
    body('milestone_id').notEmpty().withMessage('Milestone required'),
    body('progress_percentage').isFloat({ min: 0, max: 100 }).withMessage('Progress must be 0-100'),
    handleValidation,
  ],
  sendMessage: [
    body('project_id').notEmpty().withMessage('Project required'),
    body('content').trim().notEmpty().withMessage('Message content required'),
    handleValidation,
  ],
  idParam: [
    param('id').isLength({ min: 32 }).withMessage('Invalid ID format'),
    handleValidation,
  ],
  projectIdQuery: [
    query('project_id').optional().isLength({ min: 32 }),
    handleValidation,
  ],
};

module.exports = validate;
