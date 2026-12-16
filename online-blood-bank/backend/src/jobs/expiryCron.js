const cron = require('node-cron');
const prisma = require('../config/db');

async function expireOutdatedDeposits() {
  const now = new Date();
  const result = await prisma.bloodDeposit.updateMany({
    where: {
      status: 'AVAILABLE',
      expiryDate: { lte: now },
    },
    data: {
      status: 'EXPIRED',
    },
  });
  return result.count;
}

function startExpiryCron() {
  // Run daily at 01:00 AM
  cron.schedule('0 1 * * *', async () => {
    try {
      const count = await expireOutdatedDeposits();
      if (count > 0) {
        console.log(`Marked ${count} blood deposit(s) as EXPIRED.`);
      }
    } catch (err) {
      console.error('Expiry cron error:', err);
    }
  });
}

module.exports = { expireOutdatedDeposits, startExpiryCron };
