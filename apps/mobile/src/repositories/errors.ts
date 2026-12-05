export type AuthErrorCode = 'wrong_code' | 'too_many' | 'no_request' | 'not_signed_in';

/** Thrown by AuthRepository (and by writes that need a session). Screens map `code` to copy. */
export class AuthError extends Error {
  constructor(readonly code: AuthErrorCode) {
    super(`auth: ${code}`);
    this.name = 'AuthError';
  }
}

export const isAuthError = (e: unknown, code?: AuthErrorCode): e is AuthError =>
  e instanceof AuthError && (code === undefined || e.code === code);
