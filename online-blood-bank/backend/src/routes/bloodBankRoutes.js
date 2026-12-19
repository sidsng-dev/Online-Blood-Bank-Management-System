const express = require('express');
const router = express.Router();
const authCtrl = require('../controllers/authController');
const depositCtrl = require('../controllers/depositController');
const bookingCtrl = require('../controllers/bookingController');
const emergencyCtrl = require('../controllers/emergencyController');
const { authenticate, authorizeRoles } = require('../middleware/authMiddleware');

// Auth & Donor Directory
router.post('/auth/register', authCtrl.register);
router.post('/auth/login', authCtrl.login);
router.get('/auth/me', authenticate, authorizeRoles('DONOR'), authCtrl.getMyProfile);
router.patch('/auth/me', authenticate, authorizeRoles('DONOR'), authCtrl.updateMyProfile);
router.delete('/auth/me', authenticate, authorizeRoles('DONOR'), authCtrl.deleteMyAccount);
router.get('/donors', authenticate, authorizeRoles('ADMIN', 'STAFF'), authCtrl.listDonors);
router.patch('/donors/:id', authenticate, authorizeRoles('ADMIN', 'STAFF'), authCtrl.updateDonor);
router.patch('/donors/:id/phone-verification', authenticate, authorizeRoles('ADMIN'), authCtrl.updateDonorPhoneVerification);
router.get('/donor/donations', authenticate, authorizeRoles('DONOR'), depositCtrl.getDonorDonationHistory);

// Deposits, CSV & Audit Logs
router.get('/deposits', authenticate, authorizeRoles('ADMIN', 'STAFF'), depositCtrl.getDeposits);
router.get('/deposits/summary', depositCtrl.getAvailabilitySummary);
router.get('/deposits/export/csv', authenticate, authorizeRoles('ADMIN', 'STAFF'), depositCtrl.exportDepositsCsv);
router.post('/deposits', authenticate, authorizeRoles('ADMIN', 'STAFF'), depositCtrl.createDeposit);
router.get('/audit-logs', authenticate, authorizeRoles('ADMIN', 'STAFF'), depositCtrl.getAuditLogs);

// Bookings & Public Status Lookup
router.get('/bookings', authenticate, authorizeRoles('ADMIN', 'STAFF'), bookingCtrl.listBookings);
router.get('/bookings/lookup', bookingCtrl.lookupBookings);
router.post('/bookings', bookingCtrl.createBooking);
router.patch('/bookings/:id/status', authenticate, authorizeRoles('ADMIN', 'STAFF'), bookingCtrl.updateBookingStatus);

// Emergency Board & Donor Pledges
router.get('/emergencies', emergencyCtrl.listEmergencies);
router.post('/emergencies', emergencyCtrl.createEmergency);
router.post('/emergencies/:id/respond', authenticate, authorizeRoles('DONOR'), emergencyCtrl.respondToEmergency);
router.patch('/emergencies/:id/close', authenticate, authorizeRoles('ADMIN', 'STAFF'), emergencyCtrl.closeEmergency);

module.exports = router;
