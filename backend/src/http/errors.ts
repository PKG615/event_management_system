/**
 * FILE: Central Express error handler. Every failure leaves the API as { error: { code, message, details? } }.
 */
import type { ErrorRequestHandler } from 'express';
import mongoose from 'mongoose';
import multer from 'multer';
import { ZodError } from 'zod';
import { AppError, type ErrorCode } from '../errors.js';

/**
 * WHAT:  Maps each AppError code to an HTTP status (NOT_FOUND 404, SLUG_CONFLICT 409, UPLOAD_FAILED 502 ...).
 * WHY:   Keeps status decisions in one table instead of scattered through routes.
 * WHERE: errorHandler below.
 */
const STATUS: Record<ErrorCode, number> = {
  INVALID: 400, INVALID_TICKET: 400, UNAUTHENTICATED: 401, FORBIDDEN: 403, NOT_FOUND: 404,
  CONFLICT: 409, SLUG_CONFLICT: 409, CLOSED: 409, SOLD_OUT: 409, UPLOAD_FAILED: 502, NOT_VERIFIED: 403, OTP_UNAVAILABLE: 502,
};

/** Every failure leaves as { error: { code, message, details? } }. */
/**
 * WHAT:  Converts AppError, Zod validation errors, Mongoose errors, Multer upload errors and unknown errors into JSON.
 * WHY:   The Angular extractApiErrorMessage() relies on this exact shape to show readable messages (details[] become field errors).
 * WHERE: Registered last in app.ts.
 */
export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  const send = (status: number, code: string, message: string, details?: unknown) => {
    res.status(status).json({ error: { code, message, details } });
  };
  if (error instanceof AppError) return send(STATUS[error.code], error.code, error.message, error.details);
  if (error instanceof ZodError) {
    return send(400, 'INVALID', error.issues[0]?.message ?? 'Invalid input', error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })));
  }
  if (error instanceof mongoose.Error.ValidationError) {
    return send(400, 'INVALID', Object.values(error.errors)[0]?.message ?? 'Invalid input', Object.values(error.errors).map((e) => ({ field: e.path, message: e.message })));
  }
  if (error instanceof mongoose.Error.CastError) return send(400, 'INVALID', 'Invalid input');
  if (error instanceof multer.MulterError) {
    return send(400, 'INVALID', error.code === 'LIMIT_FILE_SIZE' ? 'Image is too large. Maximum size is 5 MB.' : error.message);
  }
  if (error?.code === 11000) return send(409, 'CONFLICT', 'That value already exists');
  // body-parser errors: bad JSON, body too large
  if (error?.type && error.status < 500) return send(error.status, 'INVALID', 'Invalid request body');
  console.error(error);
  return send(500, 'INTERNAL', 'Something went wrong');
};
