const prisma = require('../config/db');

async function listEmergencies(req, res, next) {
  try {
    const emergencies = await prisma.emergencyRequest.findMany({
      where: { isFulfilled: false },
      include: { responses: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json(emergencies);
  } catch (err) {
    next(err);
  }
}

async function createEmergency(req, res, next) {
  try {
    const { patientName, contactPhone, bloodGroup, unitsNeeded, location, urgency } = req.body;
    const units = Number(unitsNeeded);
    if (!patientName || !contactPhone || !bloodGroup || !location || !Number.isInteger(units) || units < 1) {
      return res.status(400).json({
        error: 'Patient name, contact phone, blood group, location, and a valid unit count are required',
      });
    }

    const item = await prisma.emergencyRequest.create({
      data: {
        patientName,
        contactPhone,
        bloodGroup,
        unitsNeeded: units,
        location,
        urgency: urgency || 'CRITICAL',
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
    const { donorName, donorPhone, bloodGroup, notes } = req.body;
    if (!Number.isInteger(emergencyRequestId) || emergencyRequestId < 1) {
      return res.status(400).json({ error: 'A valid emergency request ID is required' });
    }
    if (!donorName || !donorPhone || !bloodGroup) {
      return res.status(400).json({ error: 'Donor name, phone, and blood group are required' });
    }

    const emergency = await prisma.emergencyRequest.findUnique({
      where: { id: emergencyRequestId },
      select: { id: true, isFulfilled: true },
    });
    if (!emergency) {
      return res.status(404).json({ error: 'Emergency request not found' });
    }
    if (emergency.isFulfilled) {
      return res.status(409).json({ error: 'This emergency request is already fulfilled' });
    }

    const pledge = await prisma.emergencyResponse.create({
      data: {
        emergencyRequestId,
        donorName,
        donorPhone,
        bloodGroup,
        notes: notes || null,
      },
    });
    res.status(201).json(pledge);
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
