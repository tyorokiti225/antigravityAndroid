import crypto from 'node:crypto';

export const SESSION_COOKIE_NAME = 'ag_bridge_session';

/**
 * Parse an HTTP Cookie header string into a key-value map.
 * @param {string | undefined} cookieHeader
 * @returns {Record<string, string>}
 */
export function parseCookies(cookieHeader) {
  const result = Object.create(null);
  if (!cookieHeader || typeof cookieHeader !== 'string') {
    return result;
  }
  for (const part of cookieHeader.split(';')) {
    const eqIndex = part.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = part.slice(0, eqIndex).trim();
    const rawValue = part.slice(eqIndex + 1).trim();
    if (!key) continue;
    try {
      result[key] = decodeURIComponent(rawValue);
    } catch {
      result[key] = rawValue;
    }
  }
  return result;
}

/**
 * Compute SHA-256 digest buffer for constant-time comparison regardless of length.
 * @param {string} value
 * @returns {Buffer}
 */
function sha256(value) {
  return crypto.createHash('sha256').update(String(value), 'utf8').digest();
}

/**
 * Create an authentication and session manager with IP-based login rate limiting.
 * @param {{ password: string, sessionTtlMs?: number, maxAttempts?: number, lockDurationMs?: number }} options
 */
export function createAuthManager({
  password,
  sessionTtlMs = 86400000,
  maxAttempts = 5,
  lockDurationMs = 60000,
}) {
  if (typeof password !== 'string' || password.length === 0) {
    throw new Error('AuthManager requires a non-empty password.');
  }

  const expectedDigest = sha256(password);
  const sessions = new Map();
  const attemptsByIp = new Map();

  function pruneExpiredSessions(now = Date.now()) {
    for (const [token, expiresAt] of sessions.entries()) {
      if (expiresAt <= now) {
        sessions.delete(token);
      }
    }
  }

  function getClientKey(req) {
    return req?.ip || req?.socket?.remoteAddress || 'unknown';
  }

  function verifyPassword(candidate) {
    if (typeof candidate !== 'string' || candidate.length === 0) {
      return false;
    }
    const candidateDigest = sha256(candidate);
    return crypto.timingSafeEqual(expectedDigest, candidateDigest);
  }

  function attemptLogin(clientKey, candidatePassword) {
    const now = Date.now();
    const key = clientKey || 'unknown';
    const record = attemptsByIp.get(key) || { count: 0, lockedUntil: 0 };

    if (record.lockedUntil > now) {
      return {
        ok: false,
        locked: true,
        retryAfterSec: Math.ceil((record.lockedUntil - now) / 1000),
      };
    }

    if (record.lockedUntil > 0 && record.lockedUntil <= now) {
      record.count = 0;
      record.lockedUntil = 0;
    }

    if (verifyPassword(candidatePassword)) {
      attemptsByIp.delete(key);
      const token = createSession();
      return { ok: true, locked: false, token };
    }

    record.count += 1;
    if (record.count >= maxAttempts) {
      record.lockedUntil = now + lockDurationMs;
      attemptsByIp.set(key, record);
      return {
        ok: false,
        locked: true,
        retryAfterSec: Math.ceil(lockDurationMs / 1000),
      };
    }

    attemptsByIp.set(key, record);
    return {
      ok: false,
      locked: false,
      remainingAttempts: maxAttempts - record.count,
    };
  }

  function createSession() {
    pruneExpiredSessions();
    const token = crypto.randomBytes(32).toString('hex');
    sessions.set(token, Date.now() + sessionTtlMs);
    return token;
  }

  function verifySession(token) {
    if (!token || typeof token !== 'string') {
      return false;
    }
    const expiresAt = sessions.get(token);
    if (!expiresAt) {
      return false;
    }
    if (expiresAt <= Date.now()) {
      sessions.delete(token);
      return false;
    }
    // Slide expiration window slightly on active use.
    sessions.set(token, Date.now() + sessionTtlMs);
    return true;
  }

  function revokeSession(token) {
    if (token && typeof token === 'string') {
      sessions.delete(token);
    }
  }

  function extractTokenFromRequest(req) {
    const cookies = parseCookies(req?.headers?.cookie);
    if (cookies[SESSION_COOKIE_NAME]) {
      return cookies[SESSION_COOKIE_NAME];
    }
    const authHeader = req?.headers?.authorization;
    if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
      return authHeader.slice('Bearer '.length).trim();
    }
    return null;
  }

  function authenticateRequest(req) {
    const token = extractTokenFromRequest(req);
    return verifySession(token);
  }

  function requireAuth(req, res, next) {
    if (!authenticateRequest(req)) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    next();
  }

  function formatSessionCookie(token, { maxAgeMs = sessionTtlMs } = {}) {
    const maxAgeSec = Math.max(0, Math.floor(maxAgeMs / 1000));
    return `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}`;
  }

  function formatClearCookie() {
    return `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
  }

  return {
    getClientKey,
    verifyPassword,
    attemptLogin,
    createSession,
    verifySession,
    revokeSession,
    extractTokenFromRequest,
    authenticateRequest,
    requireAuth,
    formatSessionCookie,
    formatClearCookie,
  };
}
