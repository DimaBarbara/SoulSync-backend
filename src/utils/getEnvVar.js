require('dotenv').config();

const getEnvVar = (name, defaultValue) => {
  const value = process.env[name];
  if (value) return value;
  if (defaultValue) return defaultValue;
  throw new Error(`Missing required environment variable: ${name}`);
};

module.exports = { getEnvVar };
