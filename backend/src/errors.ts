/**
 * FILE: Application error type shared by services and HTTP layer.
 * Services throw AppError(code, message); http/errors.ts converts the code into an HTTP status.
 */
/**
 * WHAT:  List of machine-readable error codes the API can return.
 * WHY:   The frontend and tests can react to a stable code instead of parsing messages.
 * WHERE: http/errors.ts maps each code to an HTTP status.
 */
export type ErrorCode = 'NOT_FOUND' | 'INVALID' | 'CONFLICT' | 'CLOSED' | 'SOLD_OUT'
  | 'UNAUTHENTICATED' | 'FORBIDDEN' | 'NOT_VERIFIED' | 'OTP_UNAVAILABLE' | 'SLUG_CONFLICT' | 'INVALID_TICKET' | 'UPLOAD_FAILED';

/**
 * WHAT:  An Error that carries a code (e.g. NOT_FOUND, SLUG_CONFLICT, UPLOAD_FAILED).
 * WHY:   Separates expected business errors (shown to the user) from unexpected crashes (hidden as 500).
 * WHERE: Thrown in services/*.ts and routes/*.ts, caught by errorHandler.
 */
export class AppError extends Error {
  constructor(public code: ErrorCode, message: string, public details?: unknown) {
    super(message);
    this.name = 'AppError';
  }
}
