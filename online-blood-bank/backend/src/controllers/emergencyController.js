const prisma = require('../config/db');

async function listEmergencies(req, res, next) {
  try {
    const emergencies = await prisma.emergencyRequest.findMany({
      where: { isFulfilled: false },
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
    const item = await prisma.emergencyRequest.create({
      data: {
        patientName,
        contactPhone,
        bloodGroup,
        unitsNeeded: Number(unitsNeeded),
        location,
        urgency: urgency || 'CRITICAL',
      },
    });
    res.status(201).json(item);
  } catch (err) {
    next(err);
  }
}

async function closeEmergency(req, res, next) {
  try {
    const id = Number(req.params.id);
    const updated = await prisma.emergencyRequest.update({
      where: { id },
      data: { isFulfilled: true },
    });
    res.json(updated);
  } catch (err) {
    next(err);
  }
}

module.exports = { listEmergencies, createEmergency, closeEmergency };
