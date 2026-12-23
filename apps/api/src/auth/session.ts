import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import type { Credentials } from '../config.js';

export const SESSION_COOKIE = 'vinono_session';
export const SESSION_DURATION_MS = 365 * 24 * 60 * 60 * 1000;

/** Hashing first gives equal-length buffers, so the comparison leaks neither content nor length. */
export function safeEqual(a: string, b: string): boolean {
  const hash = (value: string) => createHash('sha256').update(value, 'utf8').digest();
  return timingSafeEqual(hash(a), hash(b));
}

/**
 * The signing key derives from the credentials: changing the password invalidates every
 * session, and no extra secret has to be configured.
 */
function sign(credentials: Credentials, expiresAt: number): string {
  const key = createHash('sha256')
    .update(`vinono-session\0${credentials.user}\0${credentials.password}`)
    .digest();
  return createHmac('sha256', key).update(String(expiresAt)).digest('base64url');
}

/** Stateless session token: "<expiry timestamp>.<signature>". */
export function createSessionToken(credentials: Credentials, now = Date.now()): string {
  const expiresAt = now + SESSION_DURATION_MS;
  return `${expiresAt}.${sign(credentials, expiresAt)}`;
}

export function isValidSessionToken(
  credentials: Credentials,
  token: string | undefined,
  now = Date.now(),
): boolean {
  const [expiry, signature] = token?.split('.') ?? [];
  const expiresAt = Number(expiry);
  if (!signature || !Number.isSafeInteger(expiresAt) || expiresAt <= now) return false;
  return safeEqual(signature, sign(credentials, expiresAt));
}

export function readCookie(header: string | undefined, name: string): string | undefined {
  for (const part of header?.split(';') ?? []) {
    const [key, ...value] = part.trim().split('=');
    if (key === name) return decodeURIComponent(value.join('='));
  }
  return undefined;
}
