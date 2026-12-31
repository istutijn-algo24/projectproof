import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import {
  AUTH_COOKIE_NAME,
  getCookieOptions,
  hashPassword,
  signToken,
  verifyPassword,
} from '../lib/auth.js';
import { loginSchema, registerSchema } from '../lib/validators.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { authLimiter } from '../middleware/rateLimiter.js';
import { AppError } from '../middleware/errorHandler.js';

const router = Router();

router.post('/register', authLimiter, async (req, res, next) => {
  try {
    const data = registerSchema.parse(req.body);

    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) {
      throw new AppError('An account with this email already exists.', 409);
    }

    const passwordHash = await hashPassword(data.password);
    const user = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        passwordHash,
        institution: data.institution || null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        institution: true,
        role: true,
        createdAt: true,
      },
    });

    const token = signToken(user);
    res.cookie(AUTH_COOKIE_NAME, token, getCookieOptions());
    res.status(201).json({ user, token });
  } catch (err) {
    next(err);
  }
});

router.post('/login', authLimiter, async (req, res, next) => {
  try {
    const data = loginSchema.parse(req.body);

    const userRecord = await prisma.user.findUnique({ where: { email: data.email } });
    if (!userRecord) {
      throw new AppError('Invalid email or password.', 401);
    }

    const valid = await verifyPassword(data.password, userRecord.passwordHash);
    if (!valid) {
      throw new AppError('Invalid email or password.', 401);
    }

    const user = {
      id: userRecord.id,
      name: userRecord.name,
      email: userRecord.email,
      institution: userRecord.institution,
      role: userRecord.role,
      createdAt: userRecord.createdAt,
    };

    const token = signToken(user);
    res.cookie(AUTH_COOKIE_NAME, token, getCookieOptions());
    res.json({ user, token });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', (_req, res) => {
  res.clearCookie(AUTH_COOKIE_NAME, { ...getCookieOptions(), maxAge: 0 });
  res.json({ message: 'Signed out successfully.' });
});

router.get('/me', requireAuth, async (req, res) => {
  res.json({ user: req.user });
});

export default router;
