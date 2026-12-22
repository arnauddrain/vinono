import { createHash, timingSafeEqual } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

/** Hashing first gives equal-length buffers, so the comparison leaks neither content nor length. */
function safeEqual(a: string, b: string): boolean {
  const hash = (value: string) => createHash('sha256').update(value, 'utf8').digest();
  return timingSafeEqual(hash(a), hash(b));
}

function parseBasicAuth(header: string | undefined): { user: string; password: string } | null {
  const match = header?.match(/^Basic\s+(.+)$/i);
  if (!match?.[1]) return null;
  const decoded = Buffer.from(match[1], 'base64').toString('utf8');
  const separator = decoded.indexOf(':');
  if (separator === -1) return null;
  return { user: decoded.slice(0, separator), password: decoded.slice(separator + 1) };
}

/**
 * Protects the whole site (API and static files) with HTTP Basic authentication.
 * `GET /api/health` stays public for health checks.
 */
export function basicAuth(expected: { user: string; password: string }) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (req.method === 'GET' && req.path === '/api/health') return next();

    const credentials = parseBasicAuth(req.headers.authorization);
    // Evaluate both comparisons so timing does not reveal which one failed.
    const userOk = safeEqual(credentials?.user ?? '', expected.user);
    const passwordOk = safeEqual(credentials?.password ?? '', expected.password);
    if (credentials && userOk && passwordOk) return next();

    res.setHeader('WWW-Authenticate', 'Basic realm="Vinono", charset="UTF-8"');
    res.status(401).send('Authentification requise');
  };
}
