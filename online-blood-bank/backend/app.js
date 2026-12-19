const express = require('express');
const cors = require('cors');
const bloodBankRoutes = require('./src/routes/bloodBankRoutes');
const errorHandler = require('./src/middleware/errorHandler');
const prisma = require('./src/config/db');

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

app.get('/api/health', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ ok: true, database: 'connected' });
  } catch (err) {
    console.error('Health check failed:', err);
    res.status(503).json({ ok: false, database: 'unavailable' });
  }
});

app.use('/api', bloodBankRoutes);
app.use(errorHandler);

module.exports = app;
