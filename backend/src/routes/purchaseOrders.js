const router = require('express').Router();
const ctrl = require('../controllers/poController');
const { auth, authorize } = require('../middleware/auth');

router.use(auth);
router.get('/', ctrl.getPOs);
router.get('/:id', ctrl.getPO);
router.post('/', authorize('owner', 'project_manager'), ctrl.createPO);
router.put('/:id', authorize('owner', 'project_manager'), ctrl.updatePO);
router.post('/:id/sign', ctrl.signPO);

module.exports = router;
