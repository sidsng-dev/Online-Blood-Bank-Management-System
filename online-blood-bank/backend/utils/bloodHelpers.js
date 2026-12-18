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
  expiry.setUTCDate(expiry.getUTCDate() + SHELF_LIFE_DAYS);
  return expiry;
}

function parseCalendarDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 10) === value ? date : null;
}

function isDonorEligible(lastDonationDate, today = new Date()) {
  if (!lastDonationDate) return null;
  const lastDonation = new Date(lastDonationDate);
  if (Number.isNaN(lastDonation.getTime())) return false;
  const todayUtc = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  const donationUtc = Date.UTC(
    lastDonation.getUTCFullYear(),
    lastDonation.getUTCMonth(),
    lastDonation.getUTCDate()
  );
  const daysSince = Math.floor((todayUtc - donationUtc) / (1000 * 60 * 60 * 24));
  return daysSince >= DONATION_COOLDOWN_DAYS;
}

module.exports = {
  SHELF_LIFE_DAYS,
  DONATION_COOLDOWN_DAYS,
  COMPATIBLE_DONORS,
  calculateExpiryDate,
  parseCalendarDate,
  isDonorEligible,
};
