const prisma = require('../config/db');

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
    const { query } = req.query;
    if (!query) return res.status(400).json({ error: 'Provide phone number or booking code' });

    const matches = await prisma.bloodBooking.findMany({
      where: {
        OR: [
          { patientPhone: { contains: query } },
          { bookingCode: { equals: query } },
        ],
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
    const { patientName, patientPhone, hospitalName, bloodGroup, unitsRequired, requiredDate, notes } = req.body;
    const units = Number(unitsRequired);
    const required = requiredDate ? new Date(requiredDate) : null;
    if (
      !patientName ||
      !patientPhone ||
      !hospitalName ||
      !bloodGroup ||
      !Number.isInteger(units) ||
      units < 1 ||
      !required ||
      Number.isNaN(required.getTime())
    ) {
      return res.status(400).json({ error: 'All required booking fields must be valid' });
    }

    const booking = await prisma.bloodBooking.create({
      data: {
        patientName,
        patientPhone,
        hospitalName,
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
    const { status } = req.body;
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

      if (status === 'APPROVED' && booking.status === 'PENDING') {
        const bags = await tx.bloodDeposit.findMany({
          where: {
            bloodGroup: booking.bloodGroup,
            status: 'AVAILABLE',
            expiryDate: { gt: new Date() },
            units: { gt: 0 },
          },
          orderBy: { storageDate: 'asc' },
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
          await tx.bloodDeposit.update({
            where: { id: bag.id },
            data: {
              units: nextUnits,
              status: nextUnits === 0 ? 'USED' : 'AVAILABLE',
            },
          });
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
