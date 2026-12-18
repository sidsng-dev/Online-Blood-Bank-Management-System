const express = require('express');
const cors = require('cors');
const bloodBankRoutes = require('./src/routes/bloodBankRoutes');
const errorHandler = require('./src/middleware/errorHandler');

const app = express();
const allowedOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

if (process.env.NODE_ENV === 'production' && allowedOrigins.length === 0) {
  throw new Error('CORS_ORIGIN must be set to the frontend origin in production');
}

app.use(cors({
  origin(origin, callback) {
    callback(null, !origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin));
  },
}));
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ ok: true });
});

app.use('/api', bloodBankRoutes);
app.use(errorHandler);

module.exports = app;
