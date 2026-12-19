const prisma = require('../config/db');
const { COMPATIBLE_DONORS } = require('../../utils/bloodHelpers');

async function listEmergencies(req, res, next) {
  try {
    const emergencies = await prisma.emergencyRequest.findMany({
      where: { isFulfilled: false },
      select: {
        id: true,
        bloodGroup: true,
        unitsNeeded: true,
        location: true,
        urgency: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json(emergencies);
  } catch (err) {
    next(err);
  }
}

async function createEmergency(req, res, next) {
  try {
    const { patientName, contactPhone, bloodGroup, unitsNeeded, location, urgency } = req.body || {};
    const units = Number(unitsNeeded);
    const requestUrgency = urgency || 'CRITICAL';
    if (
      typeof patientName !== 'string' ||
      !patientName.trim() ||
      typeof contactPhone !== 'string' ||
      !contactPhone.trim() ||
      !Object.prototype.hasOwnProperty.call(COMPATIBLE_DONORS, bloodGroup) ||
      typeof location !== 'string' ||
      !location.trim() ||
      !Number.isSafeInteger(units) ||
      units < 1 ||
      !['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].includes(requestUrgency)
    ) {
      return res.status(400).json({
        error: 'Patient name, contact phone, blood group, location, and a valid unit count are required',
      });
    }

    const item = await prisma.emergencyRequest.create({
      data: {
        patientName: patientName.trim(),
        contactPhone: contactPhone.trim(),
        bloodGroup,
        unitsNeeded: units,
        location: location.trim(),
        urgency: requestUrgency,
      },
    });
    res.status(201).json(item);
  } catch (err) {
    next(err);
  }
}

async function respondToEmergency(req, res, next) {
  try {
    const emergencyRequestId = Number(req.params.id);
    const { notes } = req.body || {};
    if (!Number.isInteger(emergencyRequestId) || emergencyRequestId < 1) {
      return res.status(400).json({ error: 'A valid emergency request ID is required' });
    }
    const emergency = await prisma.emergencyRequest.findUnique({
      where: { id: emergencyRequestId },
      select: { id: true, isFulfilled: true, bloodGroup: true },
    });
    if (!emergency) {
      return res.status(404).json({ error: 'Emergency request not found' });
    }
    if (emergency.isFulfilled) {
      return res.status(409).json({ error: 'This emergency request is already fulfilled' });
    }

    const donor = await prisma.user.findFirst({
      where: { id: req.user.id, role: 'DONOR' },
      select: { name: true, phone: true, bloodGroup: true },
    });
    if (!donor || !donor.bloodGroup || !COMPATIBLE_DONORS[emergency.bloodGroup]?.includes(donor.bloodGroup)) {
      return res.status(403).json({ error: 'Your donor profile is not compatible with this request' });
    }

    const pledge = await prisma.emergencyResponse.create({
      data: {
        emergencyRequestId,
        donorName: donor.name,
        donorPhone: donor.phone,
        bloodGroup: donor.bloodGroup,
        notes: typeof notes === 'string' ? notes.trim() || null : null,
      },
    });
    res.status(201).json({ id: pledge.id, emergencyRequestId: pledge.emergencyRequestId, createdAt: pledge.createdAt });
  } catch (err) {
    next(err);
  }
}

async function closeEmergency(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({ error: 'A valid emergency request ID is required' });
    }

    const existing = await prisma.emergencyRequest.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      return res.status(404).json({ error: 'Emergency request not found' });
    }

    const updated = await prisma.emergencyRequest.update({
      where: { id },
      data: { isFulfilled: true },
    });
    res.json(updated);
  } catch (err) {
    next(err);
  }
}

module.exports = { listEmergencies, createEmergency, respondToEmergency, closeEmergency };
