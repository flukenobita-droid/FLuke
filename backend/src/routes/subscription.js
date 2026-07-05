const router = require('express').Router();
const ctrl = require('../controllers/subscriptionController');
const { auth } = require('../middleware/auth');

router.get('/plans', ctrl.getPlans);
router.get('/my-subscription', auth, ctrl.getMySubscription);
router.get('/status', auth, ctrl.getSubscriptionStatus);
router.get('/check-feature', auth, ctrl.checkFeature);
router.get('/payments', auth, ctrl.getPaymentHistory);
router.post('/subscribe', auth, ctrl.subscribe);
router.post('/cancel', auth, ctrl.cancelSubscription);

module.exports = router;
