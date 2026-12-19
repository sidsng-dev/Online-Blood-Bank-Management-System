const prisma = require('../config/db');
const {
  calculateExpiryDate,
  COMPATIBLE_DONORS,
  isDonorEligible,
  parseCalendarDate,
} = require('../../utils/bloodHelpers');

async function getDeposits(req, res, next) {
  try {
    const { bloodGroup, storageArea, status } = req.query;
    if (bloodGroup && !Object.prototype.hasOwnProperty.call(COMPATIBLE_DONORS, bloodGroup)) {
      return res.status(400).json({ error: 'A valid blood group is required' });
    }
    if (status && !['AVAILABLE', 'RESERVED', 'EXPIRED', 'USED'].includes(status)) {
      return res.status(400).json({ error: 'A valid deposit status is required' });
    }
    if (storageArea && typeof storageArea !== 'string') {
      return res.status(400).json({ error: 'A valid storage area is required' });
    }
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
      by: ['bloodGroup'],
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
    const {
      bagNumber,
      bloodGroup,
      units,
      storageArea,
      storageDate,
      donationDate,
      donorId,
      donorName,
      donorContact,
    } = req.body || {};
    const unitCount = Number(units);
    const donorIdNumber = donorId == null || donorId === '' ? null : Number(donorId);
    if (
      typeof bagNumber !== 'string' ||
      !bagNumber.trim() ||
      !Object.prototype.hasOwnProperty.call(COMPATIBLE_DONORS, bloodGroup) ||
      typeof storageArea !== 'string' ||
      !storageArea.trim() ||
      !Number.isSafeInteger(unitCount) ||
      unitCount < 1 ||
      (donorIdNumber !== null && (!Number.isSafeInteger(donorIdNumber) || donorIdNumber < 1))
    ) {
      return res.status(400).json({ error: 'Valid bagNumber, bloodGroup, units, and storageArea are required' });
    }
    if (
      (donorName != null && typeof donorName !== 'string') ||
      (donorContact != null && typeof donorContact !== 'string')
    ) {
      return res.status(400).json({ error: 'Donor name and contact must be text values' });
    }

    const storedOn = storageDate ? parseCalendarDate(storageDate) : new Date();
    const donatedOn = donationDate ? parseCalendarDate(donationDate) : storedOn;
    if (!storedOn || !donatedOn) {
      return res.status(400).json({ error: 'A valid storage date is required' });
    }
    const today = parseCalendarDate(new Date().toISOString().slice(0, 10));
    if (storedOn > today || donatedOn > today || donatedOn > storedOn) {
      return res.status(400).json({ error: 'Donation and storage dates must be valid and cannot be in the future' });
    }
    const expiryDate = calculateExpiryDate(storedOn);
    const linkedDonor = donorIdNumber
      ? await prisma.user.findFirst({
          where: { id: donorIdNumber, role: 'DONOR' },
          select: { id: true, name: true, phone: true },
        })
      : null;
    if (donorIdNumber && !linkedDonor) {
      return res.status(404).json({ error: 'Registered donor not found' });
    }

    const deposit = await prisma.$transaction(async (tx) => {
      if (linkedDonor) {
        const [donor, latestDonation] = await Promise.all([
          tx.user.findUnique({
            where: { id: linkedDonor.id },
            select: { lastDonationDate: true },
          }),
          tx.bloodDeposit.findFirst({
            where: { donorId: linkedDonor.id },
            orderBy: [
              { donationDate: { sort: 'desc', nulls: 'last' } },
              { storageDate: 'desc' },
            ],
            select: { donationDate: true, storageDate: true },
          }),
        ]);
        const lastDonationDate = [donor?.lastDonationDate, latestDonation?.donationDate || latestDonation?.storageDate]
          .filter(Boolean)
          .sort((a, b) => b.getTime() - a.getTime())[0];

        if (lastDonationDate && !isDonorEligible(lastDonationDate, donatedOn)) {
          const err = new Error('Donors must wait at least 90 days between donations');
          err.statusCode = 409;
          throw err;
        }
      }

      const created = await tx.bloodDeposit.create({
        data: {
          bagNumber: bagNumber.trim(),
          bloodGroup,
          units: unitCount,
          storageArea: storageArea.trim(),
          storageDate: storedOn,
          donationDate: donatedOn,
          expiryDate,
          donatedUnits: unitCount,
          donorId: linkedDonor?.id ?? null,
          donorName: linkedDonor?.name ?? donorName?.trim() ?? null,
          donorContact: linkedDonor?.phone ?? donorContact?.trim() ?? null,
        },
      });

      if (linkedDonor) {
        const updatedDonor = await tx.user.updateMany({
          where: {
            id: linkedDonor.id,
            OR: [{ lastDonationDate: null }, { lastDonationDate: { lt: donatedOn } }],
          },
          data: { lastDonationDate: donatedOn },
        });
        if (updatedDonor.count !== 1) {
          const err = new Error('Donor donation history changed during recording. Refresh and retry.');
          err.statusCode = 409;
          throw err;
        }
      }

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

async function getDonorDonationHistory(req, res, next) {
  try {
    const deposits = await prisma.bloodDeposit.findMany({
      where: { donorId: req.user.id },
      select: {
        id: true,
        bagNumber: true,
        bloodGroup: true,
        donatedUnits: true,
        units: true,
        donationDate: true,
        storageDate: true,
        expiryDate: true,
        status: true,
      },
      orderBy: [{ donationDate: 'desc' }, { storageDate: 'desc' }],
    });

    res.json(deposits.map((deposit) => ({
      ...deposit,
      donatedUnits: deposit.donatedUnits ?? deposit.units,
      donationDate: deposit.donationDate ?? deposit.storageDate,
    })));
  } catch (err) {
    next(err);
  }
}

async function exportDepositsCsv(req, res, next) {
  try {
    const deposits = await prisma.bloodDeposit.findMany({ orderBy: { storageDate: 'asc' } });
    const header = 'BagNumber,BloodGroup,Units,StorageArea,StorageDate,ExpiryDate,Status,DonorName\n';
    const csvCell = (value) => {
      const text = String(value ?? '');
      const safeText = /^[\s]*[=+\-@]/.test(text) ? `'${text}` : text;
      return `"${safeText.replace(/"/g, '""')}"`;
    };
    const rows = deposits.map((deposit) => [
      deposit.bagNumber,
      deposit.bloodGroup,
      deposit.units,
      deposit.storageArea,
      deposit.storageDate.toISOString().slice(0, 10),
      deposit.expiryDate.toISOString().slice(0, 10),
      deposit.status,
      deposit.donorName,
    ].map(csvCell).join(',')).join('\n');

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
  getDonorDonationHistory,
  createDeposit,
  exportDepositsCsv,
  getAuditLogs,
};
