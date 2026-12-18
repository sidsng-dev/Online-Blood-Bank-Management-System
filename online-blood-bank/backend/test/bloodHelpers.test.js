const test = require('node:test');
const assert = require('node:assert/strict');
const {
  calculateExpiryDate,
  isDonorEligible,
  parseCalendarDate,
} = require('../utils/bloodHelpers');

test('calendar date parser accepts real UTC dates and rejects invalid dates', () => {
  assert.equal(parseCalendarDate('2024-02-29').toISOString(), '2024-02-29T00:00:00.000Z');
  assert.equal(parseCalendarDate('2025-02-29'), null);
  assert.equal(parseCalendarDate('2025-2-09'), null);
});

test('donor eligibility uses UTC calendar days at the 90-day boundary', () => {
  const today = new Date('2026-06-20T01:00:00.000Z');
  assert.equal(isDonorEligible(null, today), null);
  assert.equal(isDonorEligible('2026-03-22T00:00:00.000Z', today), true);
  assert.equal(isDonorEligible('2026-03-23T00:00:00.000Z', today), false);
  assert.equal(isDonorEligible('invalid-date', today), false);
});

test('shelf-life calculation adds 35 UTC calendar days', () => {
  assert.equal(
    calculateExpiryDate(parseCalendarDate('2026-12-01')).toISOString(),
    '2027-01-05T00:00:00.000Z'
  );
});
