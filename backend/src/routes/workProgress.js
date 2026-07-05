const router = require('express').Router();
const ctrl = require('../controllers/workProgressController');
const { auth, authorize } = require('../middleware/auth');

router.use(auth);
router.get('/progress', ctrl.getProgressReports);
router.post('/progress', authorize('contractor', 'project_manager'), ctrl.submitProgress);
router.post('/progress/:id/verify', authorize('engineer', 'project_manager'), ctrl.verifyProgress);
router.get('/inspections', ctrl.getInspections);
router.post('/inspections', authorize('engineer', 'project_manager'), ctrl.createInspection);
router.post('/inspections/:id/complete', authorize('engineer', 'project_manager'), ctrl.completeInspection);

module.exports = router;
