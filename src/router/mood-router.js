const { body } = require('express-validator')
const Router = require('express').Router
const router = new Router()
const moodController = require('../controllers/mood-controller')
const authMiddleware = require('../middlewares/auth-middleware')

router.post(
  '/',
  authMiddleware,
  body('text')
    .isString()
    .trim()
    .isLength({ min: 10, max: 1000 })
    .withMessage('Text must be 10-1000 characters'),
  moodController.create,
)
router.get('/',authMiddleware, moodController.getAll)

module.exports = router
