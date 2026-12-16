const SHELF_LIFE_DAYS = 35;

function calculateExpiryDate(storageDate) {
  const base = storageDate ? new Date(storageDate) : new Date();
  const expiry = new Date(base);
  expiry.setDate(expiry.getDate() + SHELF_LIFE_DAYS);
  return expiry;
}

module.exports = { SHELF_LIFE_DAYS, calculateExpiryDate };
