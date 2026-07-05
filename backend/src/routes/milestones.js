const router = require('express').Router();
const ctrl = require('../controllers/milestoneController');
const { auth, authorize } = require('../middleware/auth');

router.use(auth);
router.get('/', ctrl.getMilestones);
router.get('/:id', ctrl.getMilestone);
router.post('/', authorize('contractor', 'project_manager'), ctrl.createMilestone);
router.put('/:id', authorize('contractor', 'project_manager'), ctrl.updateMilestone);
router.post('/:id/submit', authorize('contractor'), ctrl.submitForInspection);
router.post('/:id/review', authorize('engineer', 'project_manager'), ctrl.reviewMilestone);

module.exports = router;
