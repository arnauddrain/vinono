import type { NextFunction, Request, Response } from 'express';
import type { Credentials } from '../config.js';
import { isValidSessionToken, readCookie, SESSION_COOKIE } from './session.js';

/** API routes reachable without a session. */
const PUBLIC_ROUTES = new Set(['GET /api/health', 'POST /api/auth/login', 'POST /api/auth/logout']);

/**
 * Requires a valid session cookie on every API route except the public ones.
 * Static files (the app shell, service worker, manifest, icons) stay public: they hold no
 * data, and the installed PWA must be able to update itself and show the login screen.
 */
export function requireSession(credentials: Credentials) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.path.startsWith('/api/') || PUBLIC_ROUTES.has(`${req.method} ${req.path}`)) {
      return next();
    }
    const token = readCookie(req.headers.cookie, SESSION_COOKIE);
    if (isValidSessionToken(credentials, token)) return next();
    res.status(401).json({ statusCode: 401, message: 'Connexion requise' });
  };
}
