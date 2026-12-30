const MoodModel = require('../models/mood-model')
const { analyzeMood } = require('./ai-service')

exports.createMood = async (userId, text) => {
  return analyzeMood(userId, text)
}

exports.getUserMoods = async (userId) => {
  return MoodModel.find({ userId }).sort({ date: -1 })
}