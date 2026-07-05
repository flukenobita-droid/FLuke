const router = require('express').Router();
const ctrl = require('../controllers/boqController');
const { auth, authorize } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`)
});
const upload = multer({ storage, limits: { fileSize: 50 * 1024 * 1024 } });

router.use(auth);
router.get('/items', ctrl.getBOQItems);
router.post('/items', authorize('owner', 'project_manager', 'engineer'), ctrl.createBOQItem);
router.put('/items/:id', authorize('owner', 'project_manager', 'engineer'), ctrl.updateBOQItem);
router.delete('/items/:id', authorize('owner', 'project_manager'), ctrl.deleteBOQItem);
router.get('/drawings', ctrl.getDrawings);
router.post('/drawings', authorize('owner', 'project_manager', 'engineer'), upload.single('file'), ctrl.uploadDrawing);

module.exports = router;
