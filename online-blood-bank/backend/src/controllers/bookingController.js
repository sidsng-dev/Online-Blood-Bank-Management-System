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

async function createBooking(req, res, next) {
  try {
    const { patientName, patientPhone, hospitalName, bloodGroup, unitsRequired, requiredDate, notes } = req.body;
    const booking = await prisma.bloodBooking.create({
      data: {
        patientName,
        patientPhone,
        hospitalName,
        bloodGroup,
        unitsRequired: Number(unitsRequired),
        requiredDate: new Date(requiredDate),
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

    if (status === 'APPROVED') {
      const updated = await prisma.$transaction(async (tx) => {
        const booking = await tx.bloodBooking.findUnique({ where: { id } });
        if (!booking) throw new Error('Booking not found');
        if (booking.status !== 'PENDING') return booking;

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
          const err = new Error('Insufficient available non-expired blood units');
          err.statusCode = 400;
          throw err;
        }

        let remainingToDeduct = booking.unitsRequired;
        for (const bag of bags) {
          if (remainingToDeduct <= 0) break;
          const deduct = Math.min(bag.units, remainingToDeduct);
          const nextUnits = bag.units - deduct;
          await tx.bloodDeposit.update({
            where: { id: bag.id },
            data: {
              units: nextUnits,
              status: nextUnits === 0 ? 'USED' : 'AVAILABLE',
            },
          });
          remainingToDeduct -= deduct;
        }

        return tx.bloodBooking.update({
          where: { id },
          data: { status: 'APPROVED' },
        });
      });

      return res.json(updated);
    }

    const booking = await prisma.bloodBooking.update({
      where: { id },
      data: { status },
    });
    res.json(booking);
  } catch (err) {
    next(err);
  }
}

module.exports = { listBookings, createBooking, updateBookingStatus };
