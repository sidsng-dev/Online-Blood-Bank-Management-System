const prisma = require('../config/db');
const { COMPATIBLE_DONORS, parseCalendarDate } = require('../../utils/bloodHelpers');

async function listBookings(req, res, next) {
  try {
    const bookings = await prisma.bloodBooking.findMany({
      orderBy: { createdAt: 'desc' },
    });
    res.json(bookings);
  } catch (err) {
    next(err);
  }
}

async function lookupBookings(req, res, next) {
  try {
    const query = typeof req.query.query === 'string' ? req.query.query.trim() : '';
    if (!query) return res.status(400).json({ error: 'Provide a booking reference' });

    const matches = await prisma.bloodBooking.findMany({
      where: {
        bookingCode: { equals: query },
      },
      select: {
        id: true,
        bookingCode: true,
        bloodGroup: true,
        unitsRequired: true,
        requiredDate: true,
        status: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(matches);
  } catch (err) {
    next(err);
  }
}

async function createBooking(req, res, next) {
  try {
    const { patientName, patientPhone, hospitalName, bloodGroup, unitsRequired, requiredDate, notes } = req.body || {};
    const units = Number(unitsRequired);
    const required = parseCalendarDate(requiredDate);
    if (
      typeof patientName !== 'string' ||
      !patientName.trim() ||
      typeof patientPhone !== 'string' ||
      !patientPhone.trim() ||
      typeof hospitalName !== 'string' ||
      !hospitalName.trim() ||
      !Object.prototype.hasOwnProperty.call(COMPATIBLE_DONORS, bloodGroup) ||
      !Number.isSafeInteger(units) ||
      units < 1 ||
      !required
    ) {
      return res.status(400).json({ error: 'All required booking fields must be valid' });
    }
    if (required < parseCalendarDate(new Date().toISOString().slice(0, 10))) {
      return res.status(400).json({ error: 'Required date cannot be in the past' });
    }

    const booking = await prisma.bloodBooking.create({
      data: {
        patientName: patientName.trim(),
        patientPhone: patientPhone.trim(),
        hospitalName: hospitalName.trim(),
        bloodGroup,
        unitsRequired: units,
        requiredDate: required,
        notes: notes || null,
      },
    });
    res.status(201).json(booking);
  } catch (err) {
    next(err);
  }
}

async function updateBookingStatus(req, res, next) {
  try {
    const id = Number(req.params.id);
    const { status } = req.body || {};
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({ error: 'A valid booking ID is required' });
    }
    if (!['PENDING', 'APPROVED', 'FULFILLED', 'REJECTED'].includes(status)) {
      return res.status(400).json({ error: 'A valid booking status is required' });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const booking = await tx.bloodBooking.findUnique({ where: { id } });
      if (!booking) {
        const err = new Error('Booking not found');
        err.statusCode = 404;
        throw err;
      }

      const canApproveOrReject = booking.status === 'PENDING' && ['APPROVED', 'REJECTED'].includes(status);
      const canFulfill = booking.status === 'APPROVED' && status === 'FULFILLED';
      if (!canApproveOrReject && !canFulfill) {
        const err = new Error(`Cannot change booking from ${booking.status} to ${status}`);
        err.statusCode = 409;
        throw err;
      }

      if (status === 'APPROVED') {
        const bags = await tx.bloodDeposit.findMany({
          where: {
            bloodGroup: { in: COMPATIBLE_DONORS[booking.bloodGroup] },
            status: 'AVAILABLE',
            expiryDate: { gt: new Date() },
            units: { gt: 0 },
          },
          orderBy: [{ expiryDate: 'asc' }, { storageDate: 'asc' }],
        });

        const totalAvailable = bags.reduce((sum, b) => sum + b.units, 0);
        if (totalAvailable < booking.unitsRequired) {
          const err = new Error(`Insufficient stock: only ${totalAvailable} unit(s) available`);
          err.statusCode = 400;
          throw err;
        }

        let remaining = booking.unitsRequired;
        const usedBags = [];
        for (const bag of bags) {
          if (remaining <= 0) break;
          const deduct = Math.min(bag.units, remaining);
          const nextUnits = bag.units - deduct;
          const reservation = await tx.bloodDeposit.updateMany({
            where: {
              id: bag.id,
              units: bag.units,
              status: 'AVAILABLE',
              expiryDate: { gt: new Date() },
            },
            data: {
              units: nextUnits,
              status: nextUnits === 0 ? 'USED' : 'AVAILABLE',
            },
          });
          if (reservation.count !== 1) {
            const err = new Error('Inventory changed during approval. Refresh and retry.');
            err.statusCode = 409;
            throw err;
          }
          usedBags.push(`${bag.bagNumber}(-${deduct})`);
          remaining -= deduct;
        }

        await tx.auditLog.create({
          data: {
            action: 'BOOKING_APPROVED',
            entityType: 'BloodBooking',
            entityId: String(booking.id),
            details: `Approved ${booking.unitsRequired}u ${booking.bloodGroup} for ${booking.patientName} from ${usedBags.join(', ')}`,
            performedBy: req.user?.id || null,
          },
        });
      } else {
        await tx.auditLog.create({
          data: {
            action: `BOOKING_${status}`,
            entityType: 'BloodBooking',
            entityId: String(booking.id),
            details: `Marked booking #${booking.id} (${booking.patientName}) as ${status}`,
            performedBy: req.user?.id || null,
          },
        });
      }

      return tx.bloodBooking.update({
        where: { id },
        data: { status },
      });
    });

    res.json(updated);
  } catch (err) {
    next(err);
  }
}

module.exports = { listBookings, lookupBookings, createBooking, updateBookingStatus };
