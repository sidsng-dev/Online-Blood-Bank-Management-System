const express = require('express');
const router = express.Router();
const depositCtrl = require('../controllers/depositController');
const bookingCtrl = require('../controllers/bookingController');
const emergencyCtrl = require('../controllers/emergencyController');

router.get('/deposits', depositCtrl.getDeposits);
router.get('/deposits/summary', depositCtrl.getAvailabilitySummary);
router.post('/deposits', depositCtrl.createDeposit);

router.get('/bookings', bookingCtrl.listBookings);
router.post('/bookings', bookingCtrl.createBooking);
router.patch('/bookings/:id/status', bookingCtrl.updateBookingStatus);

router.get('/emergencies', emergencyCtrl.listEmergencies);
router.post('/emergencies', emergencyCtrl.createEmergency);
router.patch('/emergencies/:id/close', emergencyCtrl.closeEmergency);

module.exports = router;
