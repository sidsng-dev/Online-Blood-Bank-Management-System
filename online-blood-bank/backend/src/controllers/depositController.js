const prisma = require('../config/db');
const { calculateExpiryDate, COMPATIBLE_DONORS } = require('../../utils/bloodHelpers');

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
    res.json({ summary, compatibilityMap: COMPATIBLE_DONORS });
  } catch (err) {
    next(err);
  }
}

async function createDeposit(req, res, next) {
  try {
    const { bagNumber, bloodGroup, units, storageArea, storageDate, donorName, donorContact } = req.body;
    const unitCount = Number(units);
    if (!bagNumber || !bloodGroup || !storageArea || !Number.isInteger(unitCount) || unitCount < 1) {
      return res.status(400).json({ error: 'Valid bagNumber, bloodGroup, units, and storageArea are required' });
    }

    const storedOn = storageDate ? new Date(storageDate) : new Date();
    if (Number.isNaN(storedOn.getTime())) {
      return res.status(400).json({ error: 'A valid storage date is required' });
    }
    const expiryDate = calculateExpiryDate(storedOn);

    const deposit = await prisma.$transaction(async (tx) => {
      const created = await tx.bloodDeposit.create({
        data: {
          bagNumber,
          bloodGroup,
          units: unitCount,
          storageArea,
          storageDate: storedOn,
          expiryDate,
          donorName: donorName || null,
          donorContact: donorContact || null,
        },
      });

      await tx.auditLog.create({
        data: {
          action: 'DEPOSIT_ADDED',
          entityType: 'BloodDeposit',
          entityId: created.bagNumber,
          details: `Added ${created.units} unit(s) of ${created.bloodGroup} to ${created.storageArea}`,
          performedBy: req.user?.id || null,
        },
      });

      return created;
    });

    res.status(201).json(deposit);
  } catch (err) {
    next(err);
  }
}

async function exportDepositsCsv(req, res, next) {
  try {
    const deposits = await prisma.bloodDeposit.findMany({ orderBy: { storageDate: 'asc' } });
    const header = 'BagNumber,BloodGroup,Units,StorageArea,StorageDate,ExpiryDate,Status,DonorName\n';
    const rows = deposits
      .map(
        (d) =>
          `"${d.bagNumber}","${d.bloodGroup}",${d.units},"${d.storageArea}","${d.storageDate.toISOString().split('T')[0]}","${d.expiryDate.toISOString().split('T')[0]}","${d.status}","${d.donorName || ''}"`
      )
      .join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="blood-depository-report.csv"');
    res.send(header + rows);
  } catch (err) {
    next(err);
  }
}

async function getAuditLogs(req, res, next) {
  try {
    const logs = await prisma.auditLog.findMany({
      include: { user: { select: { name: true, role: true } } },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    res.json(logs);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getDeposits,
  getAvailabilitySummary,
  createDeposit,
  exportDepositsCsv,
  getAuditLogs,
};
