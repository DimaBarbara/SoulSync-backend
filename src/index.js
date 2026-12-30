require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const mongoose = require('mongoose');
const router = require('./router/index');
const { getEnvVar } = require('./utils/getEnvVar.js');
const errorMiddleware = require('./middlewares/error-middleware.js');

const PORT = process.env.PORT || 5000;
const app = express();

const ALLOWED_ORIGINS = [process.env.CLIENT_URL, ...(process.env.CLIENT_URLS || '').split(',')]
  .map((url) => (url || '').trim().replace(/\/+$/, ''))
  .filter(Boolean);
if (ALLOWED_ORIGINS.length === 0) ALLOWED_ORIGINS.push('http://localhost:3002');
console.log('Server Mode:', process.env.NODE_ENV || 'development');
console.log('✅ CORS allowed origins:', ALLOWED_ORIGINS);

app.set('trust proxy', 1);
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());
app.use(
  cors({
    credentials: true,
    // Unknown origins get no CORS headers, so browsers cannot read the response
    origin: (origin, callback) => callback(null, !origin || ALLOWED_ORIGINS.includes(origin)),
  }),
);
// Block cross-site state changes and token refresh
app.use((req, res, next) => {
  const { origin } = req.headers;
  if (origin && !ALLOWED_ORIGINS.includes(origin)) {
    console.error('Blocked origin:', origin);
    return res.status(403).json({ message: 'Origin not allowed' });
  }
  next();
});

app.use('/api', router);
app.use(errorMiddleware);

const start = async () => {
  try {
    await mongoose.connect(getEnvVar('MONGO_DB_URL'));
    app.listen(PORT, () => console.log(`Server started on PORT ${PORT}`));
  } catch (e) {
    console.log(e);
  }
};

start();