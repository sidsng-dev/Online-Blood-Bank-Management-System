const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../config/db');
const { isDonorEligible } = require('../../utils/bloodHelpers');

function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role, name: user.name },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

async function register(req, res, next) {
  try {
    const { name, email, phone, password, role, bloodGroup, city, lastDonationDate } = req.body;
    if (!name || !email || !phone || !password) {
      return res.status(400).json({ error: 'Name, email, phone, and password are required' });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        name,
        email,
        phone,
        password: hashedPassword,
        role: 'DONOR',
        bloodGroup: bloodGroup || null,
        city: city || null,
        lastDonationDate: lastDonationDate ? new Date(lastDonationDate) : null,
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
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });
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
    const where = { role: 'DONOR', isAvailable: true };
    if (bloodGroup) where.bloodGroup = bloodGroup;
    if (city) where.city = { contains: city, mode: 'insensitive' };

    const donors = await prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        phone: true,
        bloodGroup: true,
        city: true,
        lastDonationDate: true,
        isAvailable: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    const enriched = donors.map((d) => ({
      ...d,
      isEligible: isDonorEligible(d.lastDonationDate),
    }));

    res.json(enriched);
  } catch (err) {
    next(err);
  }
}

module.exports = { register, login, listDonors };
