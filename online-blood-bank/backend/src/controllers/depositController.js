const prisma = require('../config/db');
const { calculateExpiryDate } = require('../utils/bloodHelpers');

async function getDeposits(req, res, next) {
  try {
    const { bloodGroup, storageArea, status } = req.query;
    const where = {};
    if (bloodGroup) where.bloodGroup = bloodGroup;
    if (storageArea) where.storageArea = storageArea;
    if (status) where.status = status;

    const deposits = await prisma.bloodDeposit.findMany({
      where,
      orderBy: { storageDate: 'asc' },
    });
    res.json(deposits);
  } catch (err) {
    next(err);
  }
}

async function getAvailabilitySummary(req, res, next) {
  try {
    const summary = await prisma.bloodDeposit.groupBy({
      by: ['bloodGroup', 'storageArea'],
      where: {
        status: 'AVAILABLE',
        expiryDate: { gt: new Date() },
        units: { gt: 0 },
      },
      _sum: { units: true },
    });
    res.json(summary);
  } catch (err) {
    next(err);
  }
}

async function createDeposit(req, res, next) {
  try {
    const { bagNumber, bloodGroup, units, storageArea, storageDate, donorName, donorContact } = req.body;
    const storedOn = storageDate ? new Date(storageDate) : new Date();
    const expiryDate = calculateExpiryDate(storedOn);

    const deposit = await prisma.bloodDeposit.create({
      data: {
        bagNumber,
        bloodGroup,
        units: Number(units) || 1,
        storageArea,
        storageDate: storedOn,
        expiryDate,
        donorName: donorName || null,
        donorContact: donorContact || null,
      },
    });
    res.status(201).json(deposit);
  } catch (err) {
    next(err);
  }
}

module.exports = { getDeposits, getAvailabilitySummary, createDeposit };
