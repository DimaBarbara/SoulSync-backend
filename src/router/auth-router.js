const { body } = require('express-validator');
const rateLimit = require('express-rate-limit');
const userController = require('../controllers/user-controller');
const Router = require('express').Router;
const router = new Router();

// Keyed by email: behind the Vercel proxy many users share the same IP
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => String(req.body?.email || '').toLowerCase(),
  message: { message: 'Too many attempts, try again later' },
});
const registrationLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 100,
  message: { message: 'Too many attempts, try again later' },
});

router.post(
  '/registration',
  registrationLimiter,
  body('email', 'Invalid email').isString().isEmail().withMessage('Invalid email'),
  body('password', 'Password is required')
    .isString()
    .isLength({ min: 8, max: 32 })
    .withMessage('Password must be 8-32 characters'),
  userController.registration,
);
// No length rule on login: older accounts may have shorter passwords
router.post(
  '/login',
  loginLimiter,
  body('email', 'Invalid email').isString().isEmail().withMessage('Invalid email'),
  body('password', 'Password is required').isString().notEmpty().isLength({ max: 72 }).withMessage('Password is required'),
  userController.login,
);
router.post('/logout', userController.logout);
router.get('/activate/:link', userController.activate);
router.get('/refresh', userController.refresh);

module.exports = router;
