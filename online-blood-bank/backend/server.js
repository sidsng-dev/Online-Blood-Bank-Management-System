require('dotenv').config();
const app = require('./src/app');
const { startExpiryCron, expireOutdatedDeposits } = require('./src/jobs/expiryCron');

const PORT = process.env.PORT || 5001;

app.listen(PORT, async () => {
  console.log(`Server running on http://localhost:${PORT}`);
  await expireOutdatedDeposits();
  startExpiryCron();
});
