import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma.js';
import { authenticate } from '../middleware/authenticate.js';

const router = Router();

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET || JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET must contain at least 32 characters.');
}

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    createdAt: user.createdAt,
  };
}

function createToken(user) {
  return jwt.sign({}, JWT_SECRET, {
    subject: user.id,
    expiresIn: '1h',
  });
}

// POST /api/v1/auth/register
router.post('/register', async (request, response) => {
  try {
    const { name, email, password, phone } = request.body ?? {};

    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string'
    ) {
      return response.status(400).json({
        message: 'Name, email and password are required.',
      });
    }

    const normalizedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPhone =
      typeof phone === 'string' && phone.trim()
        ? phone.trim()
        : null;

    if (normalizedName.length < 2 || normalizedName.length > 80) {
      return response.status(400).json({
        message: 'Name must be between 2 and 80 characters.',
      });
    }

    if (
      normalizedEmail.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
    ) {
      return response.status(400).json({
        message: 'Please provide a valid email address.',
      });
    }

    if (
      password.length < 8 ||
      Buffer.byteLength(password, 'utf8') > 72
    ) {
      return response.status(400).json({
        message: 'Password must be at least 8 characters and no more than 72 bytes.',
      });
    }

    if (normalizedPhone && normalizedPhone.length > 20) {
      return response.status(400).json({
        message: 'Phone number must not exceed 20 characters.',
      });
    }

    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      return response.status(409).json({
        message: 'An account with this email already exists.',
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        name: normalizedName,
        email: normalizedEmail,
        passwordHash,
        phone: normalizedPhone,
        // Role is deliberately not accepted from the request.
      },
    });

    return response.status(201).json({
      message: 'Registration successful.',
      token: createToken(user),
      user: publicUser(user),
    });
  } catch (error) {
    if (error.code === 'P2002') {
      return response.status(409).json({
        message: 'An account with this email already exists.',
      });
    }

    console.error('Registration error:', error);

    return response.status(500).json({
      message: 'Unable to complete registration.',
    });
  }
});

// POST /api/v1/auth/login
router.post('/login', async (request, response) => {
  try {
    const { email, password } = request.body ?? {};

    if (
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !email.trim() ||
      !password
    ) {
      return response.status(400).json({
        message: 'Email and password are required.',
      });
    }

    const user = await prisma.user.findUnique({
      where: {
        email: email.trim().toLowerCase(),
      },
    });

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return response.status(401).json({
        message: 'Invalid email or password.',
      });
    }

    return response.json({
      message: 'Login successful.',
      token: createToken(user),
      user: publicUser(user),
    });
  } catch (error) {
    console.error('Login error:', error);

    return response.status(500).json({
      message: 'Unable to complete login.',
    });
  }
});

// GET /api/v1/auth/me
router.get('/me', authenticate, async (request, response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: request.auth.userId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        createdAt: true,
      },
    });

    if (!user) {
      return response.status(401).json({
        message: 'User account no longer exists.',
      });
    }

    return response.json({ user });
  } catch (error) {
    console.error('Profile error:', error);

    return response.status(500).json({
      message: 'Unable to retrieve profile.',
    });
  }
});

export default router;
