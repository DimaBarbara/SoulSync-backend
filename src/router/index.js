const Router = require('express').Router;
const router = new Router();
const moodRouter = require('./mood-router')
const authRouter = require('./auth-router');

//mood
router.use('/mood', moodRouter)

//auth
router.use('/auth', authRouter)

module.exports = router;
