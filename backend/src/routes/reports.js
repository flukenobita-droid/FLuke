const router = require('express').Router();
const ctrl = require('../controllers/reportController');
const { auth } = require('../middleware/auth');

router.use(auth);
router.get('/dashboard', ctrl.getDashboardStats);
router.get('/reports', ctrl.getReports);
router.get('/audit', ctrl.getAuditTrail);
router.get('/messages', ctrl.getMessages);
router.post('/messages', ctrl.sendMessage);
router.put('/messages/:projectId/read', ctrl.markAsRead);
router.get('/notifications', ctrl.getNotifications);
router.put('/notifications/:id/read', ctrl.markNotificationRead);
router.put('/notifications/read-all', ctrl.markAllNotificationsRead);

module.exports = router;
