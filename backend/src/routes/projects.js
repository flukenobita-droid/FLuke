const router = require('express').Router();
const ctrl = require('../controllers/projectController');
const { auth, authorize } = require('../middleware/auth');
const { checkProjectLimit } = require('../middleware/subscription');

router.use(auth);
router.get('/', ctrl.getProjects);
router.get('/:id', ctrl.getProject);
router.post('/', authorize('owner', 'project_manager'), checkProjectLimit, ctrl.createProject);
router.put('/:id', authorize('owner', 'project_manager'), ctrl.updateProject);
router.post('/:id/members', authorize('owner', 'project_manager'), ctrl.addMember);

module.exports = router;
