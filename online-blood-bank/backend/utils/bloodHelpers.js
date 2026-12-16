const SHELF_LIFE_DAYS = 35;
const DONATION_COOLDOWN_DAYS = 90;

// Map of recipient blood group -> compatible donor blood groups
const COMPATIBLE_DONORS = {
  O_NEG: ['O_NEG'],
  O_POS: ['O_NEG', 'O_POS'],
  A_NEG: ['O_NEG', 'A_NEG'],
  A_POS: ['O_NEG', 'O_POS', 'A_NEG', 'A_POS'],
  B_NEG: ['O_NEG', 'B_NEG'],
  B_POS: ['O_NEG', 'O_POS', 'B_NEG', 'B_POS'],
  AB_NEG: ['O_NEG', 'A_NEG', 'B_NEG', 'AB_NEG'],
  AB_POS: ['O_NEG', 'O_POS', 'A_NEG', 'A_POS', 'B_NEG', 'B_POS', 'AB_NEG', 'AB_POS'],
};

function calculateExpiryDate(storageDate) {
  const base = storageDate ? new Date(storageDate) : new Date();
  const expiry = new Date(base);
  expiry.setDate(expiry.getDate() + SHELF_LIFE_DAYS);
  return expiry;
}

function isDonorEligible(lastDonationDate) {
  if (!lastDonationDate) return true;
  const daysSince = Math.floor((Date.now() - new Date(lastDonationDate).getTime()) / (1000 * 60 * 60 * 24));
  return daysSince >= DONATION_COOLDOWN_DAYS;
}

module.exports = {
  SHELF_LIFE_DAYS,
  DONATION_COOLDOWN_DAYS,
  COMPATIBLE_DONORS,
  calculateExpiryDate,
  isDonorEligible,
};
