import { ZodError } from 'zod';

export class AppError extends Error {
  constructor(message, statusCode = 400, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}

export function notFoundHandler(req, res) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

export function errorHandler(err, req, res, _next) {
  if (err instanceof ZodError) {
    const fieldErrors = err.flatten().fieldErrors;
    const firstMsg = Object.values(fieldErrors).flat()[0] || 'Validation failed';
    return res.status(400).json({
      error: firstMsg,
      details: fieldErrors,
    });
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
  }

  // Prisma known error handling
  if (err?.code === 'P2002') {
    return res.status(409).json({ error: 'A record with this unique value already exists.' });
  }
  if (err?.code === 'P2025') {
    return res.status(404).json({ error: 'Requested record was not found.' });
  }

  console.error('Unhandled server error:', err);
  const status = err.statusCode || err.status || 500;
  res.status(status).json({
    error: status === 500 ? 'Internal server error. Please try again.' : err.message,
  });
}
