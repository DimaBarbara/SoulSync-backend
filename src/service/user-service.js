const UserModel = require('../models/user-model');
const bcrypt = require('bcrypt');
const uuid = require('uuid');
const mailService = require('./mail-service');
const tokenService = require('./token-service');
const UserDto = require('../dtos/user-dto');
const { getEnvVar } = require('../utils/getEnvVar');
const ApiError = require('../exceptions/api-error');

// Case-insensitive match; exact match wins for accounts created before normalization
const CASE_INSENSITIVE = { locale: 'en', strength: 2 };
async function findByEmail(email) {
  return (
    (await UserModel.findOne({ email })) ||
    UserModel.findOne({ email }).collation(CASE_INSENSITIVE)
  );
}

class UserService {

  async registration(email, password) {
    const candidate = await findByEmail(email);
    if (candidate) {
      throw ApiError.BadRequest('Email in use')
    }
    const hashPassword = await bcrypt.hash(password, 12);
    const activationLink = uuid.v4();

    const user = await UserModel.create({
      email: email.toLowerCase(),
      password: hashPassword,
      activationLink,
    });
    
    // ОШИБКА ТАЙМАУТА (ETIMEDOUT) НА RENDER:
    /*
    await mailService.sendActivationMail(email, `${getEnvVar('API_URL')}/api/auth/activate/${activationLink}`);
    */
    
    const userDto = new UserDto(user);
    const tokens = tokenService.generateTokens({ ...userDto });
    await tokenService.saveToken(userDto.id, tokens.refreshToken);

    return { ...tokens, user: userDto };
  }


  async activate(activationLink) {
    const user = await UserModel.findOne({activationLink})
    if(!user) {
      throw ApiError.BadRequest('Incorrect activation link')
    }
    user.isActivated = true;
    await user.save();

  }

  async login(email, password) {
    const user = await findByEmail(email)
    if(!user) {
      throw ApiError.BadRequest('User not found')
    }
      const isPassEquals = await bcrypt.compare(password, user.password)
      if(!isPassEquals) {
        throw ApiError.BadRequest('Invalid password')
      }
      // if (!user.isActivated) { throw ApiError.BadRequest('Account not activated'); }
      
      const userDto = new UserDto(user);
      const tokens = tokenService.generateTokens({ ...userDto });
      await tokenService.saveToken(userDto.id, tokens.refreshToken);

      return { ...tokens, user: userDto };

  }

  async logout(refreshToken) {
    const token = await tokenService.removeToken(refreshToken);
    return token;
  }

  async refresh(refreshToken) {
    if(!refreshToken) {
      throw ApiError.Unauthorized()
    }
    const userData = tokenService.validateRefreshToken(refreshToken);
    const tokenFromDatabase = await tokenService.findToken(refreshToken);
    if(!userData || !tokenFromDatabase) {
      throw ApiError.Unauthorized()
    }
    const user = await UserModel.findById(userData.id)
    if (!user) {
      throw ApiError.Unauthorized()
    }
     const userDto = new UserDto(user);
      const tokens = tokenService.generateTokens({ ...userDto });
      await tokenService.saveToken(userDto.id, tokens.refreshToken, refreshToken);

      return { ...tokens, user: userDto };
  }
}

module.exports = new UserService();
