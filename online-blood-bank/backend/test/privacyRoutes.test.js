process.env.DATABASE_URL ||= 'postgresql://test:test@localhost:5432/test';
process.env.JWT_SECRET = 'privacy-route-test-secret';

const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const app = require('../app');
const prisma = require('../src/config/db');

test('donor directory is private and omits unverified phone numbers', async (t) => {
  const originalFindMany = prisma.user.findMany;
  const findManyCalls = [];
  prisma.user.findMany = async (args) => {
    findManyCalls.push(args);
    return [{
      id: 8,
      name: 'Private Donor',
      phone: '5550100',
      phoneVerified: false,
      bloodGroup: 'O_NEG',
      city: 'Example City',
      lastDonationDate: null,
    }];
  };
  t.after(() => { prisma.user.findMany = originalFindMany; });
  const server = app.listen(0);
  t.after(() => new Promise((resolve) => server.close(resolve)));
  await new Promise((resolve) => server.once('listening', resolve));
  const address = server.address();
  const url = `http://127.0.0.1:${address.port}/api/donors`;

  const anonymousResponse = await fetch(url);
  assert.equal(anonymousResponse.status, 401);

  const donorToken = jwt.sign({ id: 9, role: 'DONOR' }, process.env.JWT_SECRET);
  const donorResponse = await fetch(url, { headers: { Authorization: `Bearer ${donorToken}` } });
  assert.equal(donorResponse.status, 403);

  const staffToken = jwt.sign({ id: 10, role: 'STAFF' }, process.env.JWT_SECRET);
  const staffResponse = await fetch(url, { headers: { Authorization: `Bearer ${staffToken}` } });
  assert.equal(staffResponse.status, 200);
  const [donor] = await staffResponse.json();
  assert.equal(donor.phone, null);
  assert.equal(donor.phoneVerified, false);
  assert.equal(findManyCalls.length, 1);
});

test('booking tracking searches only by booking reference and returns no patient fields', async (t) => {
  const originalFindMany = prisma.bloodBooking.findMany;
  let findManyArgs;
  prisma.bloodBooking.findMany = async (args) => {
    findManyArgs = args;
    return [];
  };
  t.after(() => { prisma.bloodBooking.findMany = originalFindMany; });
  const server = app.listen(0);
  t.after(() => new Promise((resolve) => server.close(resolve)));
  await new Promise((resolve) => server.once('listening', resolve));
  const address = server.address();

  const response = await fetch(`http://127.0.0.1:${address.port}/api/bookings/lookup?query=5550100`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), []);
  assert.deepEqual(findManyArgs.where, { bookingCode: { equals: '5550100' } });
  assert.equal(findManyArgs.select.patientName, undefined);
  assert.equal(findManyArgs.select.patientPhone, undefined);
  assert.equal(findManyArgs.select.hospitalName, undefined);
});

test('public emergency listings omit patient and donor contact details', async (t) => {
  const originalFindMany = prisma.emergencyRequest.findMany;
  let findManyArgs;
  prisma.emergencyRequest.findMany = async (args) => {
    findManyArgs = args;
    return [{
      id: 2,
      bloodGroup: 'A_POS',
      unitsNeeded: 1,
      location: 'Example Hospital',
      urgency: 'HIGH',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    }];
  };
  t.after(() => { prisma.emergencyRequest.findMany = originalFindMany; });
  const server = app.listen(0);
  t.after(() => new Promise((resolve) => server.close(resolve)));
  await new Promise((resolve) => server.once('listening', resolve));
  const address = server.address();

  const response = await fetch(`http://127.0.0.1:${address.port}/api/emergencies`);
  assert.equal(response.status, 200);
  const [emergency] = await response.json();
  assert.equal(emergency.patientName, undefined);
  assert.equal(emergency.contactPhone, undefined);
  assert.equal(findManyArgs.select.patientName, undefined);
  assert.equal(findManyArgs.select.contactPhone, undefined);
});

test('health endpoint reports database failures as unavailable', async (t) => {
  const originalQueryRaw = prisma.$queryRaw;
  const originalConsoleError = console.error;
  prisma.$queryRaw = async () => { throw new Error('database unavailable'); };
  console.error = () => {};
  t.after(() => {
    prisma.$queryRaw = originalQueryRaw;
    console.error = originalConsoleError;
  });
  const server = app.listen(0);
  t.after(() => new Promise((resolve) => server.close(resolve)));
  await new Promise((resolve) => server.once('listening', resolve));
  const address = server.address();

  const response = await fetch(`http://127.0.0.1:${address.port}/api/health`);
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { ok: false, database: 'unavailable' });
});
