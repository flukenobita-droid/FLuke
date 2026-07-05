const router = require('express').Router();
const ctrl = require('../controllers/paymentController');
const { auth, authorize } = require('../middleware/auth');

router.use(auth);
router.get('/', ctrl.getPayments);
router.get('/summary', ctrl.getFinancialSummary);
router.get('/:id', ctrl.getPayment);
router.post('/request', authorize('contractor'), ctrl.requestPayment);
router.post('/:id/approve', authorize('owner', 'finance', 'project_manager'), ctrl.approvePayment);
router.post('/:id/process', authorize('finance'), ctrl.processPayment);

module.exports = router;
