export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const badRequest = (message, details) => new ApiError(400, 'bad_request', message, details);
export const unauthorized = () => new ApiError(401, 'unauthorized', 'Sign in to continue');
export const forbidden = (message = 'You do not have access to this') => new ApiError(403, 'forbidden', message);
export const notFound = (message = 'Not found') => new ApiError(404, 'not_found', message);
export const tooMany = (code, retryAfter) =>
  new ApiError(429, code, 'Too many attempts. Try again later.', { retryAfter });
