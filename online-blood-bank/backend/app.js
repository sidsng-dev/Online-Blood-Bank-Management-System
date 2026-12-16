const express = require('express');
const cors = require('cors');
const bloodBankRoutes = require('./src/routes/bloodBankRoutes');
const errorHandler = require('./src/middleware/errorHandler');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ ok: true });
});

app.use('/api', bloodBankRoutes);
app.use(errorHandler);

module.exports = app;
