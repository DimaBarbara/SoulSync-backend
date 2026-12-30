const { validationResult } = require('express-validator');
const userService = require('../service/user-service');
const { getEnvVar } = require('../utils/getEnvVar');
const ApiError = require('../exceptions/api-error');

const COOKIE_OPTIONS = { httpOnly: true, sameSite: 'lax', secure: true };
const MAX_AGE = 30 * 24 * 60 * 60 * 1000;

function checkValidation(req) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const list = errors.array();
    throw ApiError.BadRequest(list[0].msg, list.map(({ path, msg }) => ({ path, msg })));
  }
}

// The refresh token travels only in the httpOnly cookie, never in the JSON body
function sendSession(res, status, message, { refreshToken, ...data }) {
  res.cookie('refreshToken', refreshToken, { ...COOKIE_OPTIONS, maxAge: MAX_AGE });
  return res.status(status).json({ status, message, data });
}

class UserController {
  async registration(req, res, next) {
    try {
      checkValidation(req);
      const { email, password } = req.body;
      const userData = await userService.registration(email, password);
      return sendSession(res, 201, 'Successfully registered a user!', userData);
    } catch (e) {
      next(e);
    }
  }

  async login(req, res, next) {
    try {
      checkValidation(req);
      const { email, password } = req.body;
      const userData = await userService.login(email, password);
      return sendSession(res, 200, 'Successfully logged in!', userData);
    } catch (e) {
      next(e);
    }
  }

  async logout(req, res, next) {
    try {
      const { refreshToken } = req.cookies;
      await userService.logout(refreshToken);
      res.clearCookie('refreshToken', COOKIE_OPTIONS);
      return res.status(204).end();
    } catch (e) {
      next(e);
    }
  }

  async activate(req, res, next) {
    try {
      await userService.activate(req.params.link);
      return res.redirect(getEnvVar('CLIENT_URL'));
    } catch (e) {
      next(e);
    }
  }

  async refresh(req, res, next) {
    try {
      const { refreshToken } = req.cookies;
      const userData = await userService.refresh(refreshToken);
      return sendSession(res, 200, 'Successfully refreshed token!', userData);
    } catch (e) {
      next(e);
    }
  }
}

module.exports = new UserController();
