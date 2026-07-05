const router = require('express').Router();
const auth = require('../controllers/authController');
const { auth: authMw, authorize } = require('../middleware/auth');

router.post('/login', auth.login);
router.post('/register', auth.register);
router.get('/me', authMw, auth.getMe);
router.put('/me', authMw, auth.updateProfile);
router.get('/users', authMw, auth.getUsers);

module.exports = router;
