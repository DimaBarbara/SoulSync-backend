const { randomUUID } = require('crypto');
const jwt = require('jsonwebtoken');
const { getEnvVar } = require('../utils/getEnvVar');
const tokenModel = require('../models/token-model');

class TokenService {

  generateTokens(payload) {
    const accessToken = jwt.sign(payload, getEnvVar('JWT_ACCESS_SECRET'), {
      expiresIn: '15m',
    });
    const refreshToken = jwt.sign(payload, getEnvVar('JWT_REFRESH_SECRET'), {
      expiresIn: '30d',
      jwtid: randomUUID(),
    });
    return {
      accessToken,
      refreshToken,
    };
  }

  validateAccessToken(token) {
    try {
      const userData = jwt.verify(token, getEnvVar('JWT_ACCESS_SECRET'));
      return userData
    } catch (error) {
      console.log('Invalid access token:', error.message)
    }
  }
  validateRefreshToken(token) {
    try {
      const userData = jwt.verify(token, getEnvVar('JWT_REFRESH_SECRET'));
      return userData
    } catch (error) {
      
    }
  }

  // One record per device; refreshing replaces only that device's token
  async saveToken(userId, refreshToken, oldRefreshToken) {
    if (oldRefreshToken) {
      const tokenData = await tokenModel.findOne({ refreshToken: oldRefreshToken });
      if (tokenData) {
        tokenData.refreshToken = refreshToken;
        tokenData.createdAt = new Date();
        return tokenData.save();
      }
    }
    return tokenModel.create({ user: userId, refreshToken });
  }

  async removeToken(refreshToken) {
    const tokenData = await tokenModel.deleteOne({refreshToken})
    return tokenData

  }

  async findToken(refreshToken) {
    const tokenData = await tokenModel.findOne({refreshToken})
    return tokenData

  }


}

module.exports = new TokenService();
