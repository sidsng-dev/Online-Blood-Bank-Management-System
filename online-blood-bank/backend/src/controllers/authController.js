const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const prisma = require('../config/db');
const { COMPATIBLE_DONORS, isDonorEligible, parseCalendarDate } = require('../../utils/bloodHelpers');

const DONOR_PROFILE_FIELDS = {
  id: true,
  name: true,
  email: true,
  role: true,
  phone: true,
  bloodGroup: true,
  city: true,
  dateOfBirth: true,
  lastDonationDate: true,
};

function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role, name: user.name },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

async function getMyProfile(req, res, next) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: DONOR_PROFILE_FIELDS,
    });
    if (!user || user.role !== 'DONOR') {
      return res.status(404).json({ error: 'Donor profile not found' });
    }
    res.json(user);
  } catch (err) {
    next(err);
  }
}

async function updateMyProfile(req, res, next) {
  try {
    const { name, email, phone, bloodGroup, city, dateOfBirth } = req.body || {};
    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanPhone = typeof phone === 'string' ? phone.trim() : '';
    const cleanCity = typeof city === 'string' ? city.trim() : '';
    const parsedDateOfBirth = parseCalendarDate(dateOfBirth);

    if (
      !cleanName ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) ||
      !cleanPhone ||
      !cleanCity ||
      !Object.prototype.hasOwnProperty.call(COMPATIBLE_DONORS, bloodGroup) ||
      !parsedDateOfBirth
    ) {
      return res.status(400).json({ error: 'Name, valid email, phone, blood group, city, and date of birth are required' });
    }
    if (parsedDateOfBirth > parseCalendarDate(new Date().toISOString().slice(0, 10))) {
      return res.status(400).json({ error: 'Date of birth cannot be in the future' });
    }

    const duplicateEmail = await prisma.user.findFirst({
      where: {
        id: { not: req.user.id },
        email: { equals: cleanEmail, mode: 'insensitive' },
      },
      select: { id: true },
    });
    if (duplicateEmail) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    const updated = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        bloodGroup,
        city: cleanCity,
        dateOfBirth: parsedDateOfBirth,
      },
      select: DONOR_PROFILE_FIELDS,
    });
    res.json(updated);
  } catch (err) {
    next(err);
  }
}

async function deleteMyAccount(req, res, next) {
  try {
    const { password } = req.body || {};
    if (typeof password !== 'string' || !password) {
      return res.status(400).json({ error: 'Your password is required to delete your account' });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { id: true, role: true, password: true },
    });
    if (!user || user.role !== 'DONOR') {
      return res.status(404).json({ error: 'Donor account not found' });
    }
    if (!(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: 'Password is incorrect' });
    }

    await prisma.$transaction(async (tx) => {
      await tx.bloodDeposit.updateMany({
        where: { donorId: user.id },
        data: { donorId: null, donorName: 'Former donor', donorContact: null },
      });
      await tx.auditLog.updateMany({
        where: { performedBy: user.id },
        data: { performedBy: null },
      });
      await tx.user.delete({ where: { id: user.id } });
    });

    res.status(204).end();
  } catch (err) {
    next(err);
  }
}

async function updateDonor(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id < 1) {
      return res.status(400).json({ error: 'A valid donor ID is required' });
    }

    const { name, phone, bloodGroup, city } = req.body || {};
    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanPhone = typeof phone === 'string' ? phone.trim() : '';
    const cleanCity = typeof city === 'string' ? city.trim() : '';
    if (
      !cleanName ||
      (phone !== undefined && !cleanPhone) ||
      !cleanCity ||
      !Object.prototype.hasOwnProperty.call(COMPATIBLE_DONORS, bloodGroup)
    ) {
      return res.status(400).json({ error: 'Name, blood group, and city are required; a provided phone number must be valid' });
    }

    const donor = await prisma.user.findFirst({ where: { id, role: 'DONOR' }, select: { id: true, phone: true } });
    if (!donor) return res.status(404).json({ error: 'Donor not found' });

    const updated = await prisma.user.update({
      where: { id },
      data: {
        name: cleanName,
        ...(phone !== undefined && cleanPhone !== donor.phone
          ? { phone: cleanPhone, phoneVerified: false }
          : {}),
        bloodGroup,
        city: cleanCity,
      },
      select: { id: true, name: true, email: true, phone: true, phoneVerified: true, bloodGroup: true, city: true },
    });
    res.json({ ...updated, phone: updated.phoneVerified ? updated.phone : null });
  } catch (err) {
    next(err);
  }
}

async function updateDonorPhoneVerification(req, res, next) {
  try {
    const id = Number(req.params.id);
    const { phoneVerified } = req.body || {};
    if (!Number.isSafeInteger(id) || id < 1 || typeof phoneVerified !== 'boolean') {
      return res.status(400).json({ error: 'A valid donor ID and phone verification status are required' });
    }

    const donor = await prisma.user.findFirst({
      where: { id, role: 'DONOR' },
      select: { id: true },
    });
    if (!donor) return res.status(404).json({ error: 'Donor not found' });

    const updated = await prisma.user.update({
      where: { id },
      data: { phoneVerified },
      select: { id: true, phoneVerified: true },
    });
    res.json(updated);
  } catch (err) {
    next(err);
  }
}

async function register(req, res, next) {
  try {
    const {
      name,
      email,
      phone,
      password,
      role = 'DONOR',
      bloodGroup,
      city,
      dateOfBirth,
      staffRegistrationCode,
    } = req.body || {};
    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanPhone = typeof phone === 'string' ? phone.trim() : '';

    if (!cleanName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || !cleanPhone || typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({ error: 'Name, valid email, phone, and a password of at least 8 characters are required' });
    }

    if (role !== 'DONOR' && role !== 'STAFF') {
      return res.status(400).json({ error: 'A valid registration role is required' });
    }

    if (role === 'STAFF') {
      const expectedCode = process.env.STAFF_REGISTRATION_CODE || '';
      const providedCode = typeof staffRegistrationCode === 'string' ? staffRegistrationCode : '';
      const expectedBuffer = Buffer.from(expectedCode);
      const providedBuffer = Buffer.from(providedCode);
      if (
        expectedBuffer.length === 0 ||
        expectedBuffer.length !== providedBuffer.length ||
        !crypto.timingSafeEqual(expectedBuffer, providedBuffer)
      ) {
        return res.status(403).json({ error: 'A valid staff registration code is required' });
      }
    } else if (
      !Object.prototype.hasOwnProperty.call(COMPATIBLE_DONORS, bloodGroup) ||
      typeof city !== 'string' ||
      !city.trim()
    ) {
      return res.status(400).json({ error: 'Donor registration requires a valid blood group and city' });
    }

    let parsedDateOfBirth = null;
    if (role === 'DONOR') {
      parsedDateOfBirth = parseCalendarDate(dateOfBirth);
      if (!parsedDateOfBirth) {
        return res.status(400).json({ error: 'A valid date of birth is required' });
      }
      if (parsedDateOfBirth > parseCalendarDate(new Date().toISOString().slice(0, 10))) {
        return res.status(400).json({ error: 'Date of birth cannot be in the future' });
      }
    }

    const existing = await prisma.user.findFirst({
      where: { email: { equals: cleanEmail, mode: 'insensitive' } },
    });
    if (existing) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        password: hashedPassword,
        role,
        bloodGroup: role === 'DONOR' ? bloodGroup : null,
        city: role === 'DONOR' ? city.trim() : null,
        dateOfBirth: role === 'DONOR' ? parsedDateOfBirth : null,
        lastDonationDate: null,
      },
    });

    const token = signToken(user);
    res.status(201).json({
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role, bloodGroup: user.bloodGroup },
    });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    const user = await prisma.user.findFirst({
      where: { email: { equals: email.trim(), mode: 'insensitive' } },
    });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = signToken(user);
    res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role, bloodGroup: user.bloodGroup },
    });
  } catch (err) {
    next(err);
  }
}

async function listDonors(req, res, next) {
  try {
    const { bloodGroup, city } = req.query;
    if (bloodGroup && !Object.prototype.hasOwnProperty.call(COMPATIBLE_DONORS, bloodGroup)) {
      return res.status(400).json({ error: 'A valid blood group is required' });
    }
    if (city && typeof city !== 'string') {
      return res.status(400).json({ error: 'A valid city is required' });
    }
    const where = {
      role: 'DONOR',
      isAvailable: true,
      bloodGroup: { not: null },
      city: { not: '' },
      phone: { not: '' },
    };
    if (bloodGroup) where.bloodGroup = bloodGroup;
    if (city?.trim()) where.city = { contains: city.trim(), mode: 'insensitive' };

    const donors = await prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        phone: true,
        phoneVerified: true,
        bloodGroup: true,
        city: true,
        lastDonationDate: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    const enriched = donors.map((d) => ({
      ...d,
      phone: d.phoneVerified ? d.phone : null,
      isEligible: isDonorEligible(d.lastDonationDate),
    }));

    res.json(enriched);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  register,
  login,
  listDonors,
  getMyProfile,
  updateMyProfile,
  deleteMyAccount,
  updateDonor,
  updateDonorPhoneVerification,
};
