import crypto from 'node:crypto';
import { db } from '../db.js';
import { HttpError } from './crud.js';

const DEFAULT_SESSION_TTL_HOURS = 12;

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function sessionTtlMs() {
  const hours = Number(process.env.AUTH_SESSION_TTL_HOURS || DEFAULT_SESSION_TTL_HOURS);
  return Math.max(1, Number.isFinite(hours) ? hours : DEFAULT_SESSION_TTL_HOURS) * 60 * 60 * 1000;
}

function bearerToken(req) {
  const header = String(req.headers.authorization || '');
  if (!header.startsWith('Bearer ')) return '';
  return header.slice(7).trim();
}

export function publicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    org: user.org,
    status: user.status,
  };
}

export function issueSession(userId) {
  const token = `cocare_session_${crypto.randomBytes(32).toString('hex')}`;
  const now = new Date();
  const expiresAt = new Date(now.getTime() + sessionTtlMs()).toISOString();

  db.update((data) => {
    data.authSessions = Array.isArray(data.authSessions) ? data.authSessions : [];
    const nowMs = Date.now();
    data.authSessions = data.authSessions.filter(
      (session) => new Date(session.expiresAt).getTime() > nowMs,
    );
    data.authSessions.push({
      tokenHash: hashToken(token),
      userId,
      createdAt: now.toISOString(),
      expiresAt,
    });
  });

  return { token, expiresAt };
}

export function authenticateRequest(req, { optional = false } = {}) {
  const token = bearerToken(req);
  if (!token) {
    if (optional) return null;
    throw new HttpError(401, 'Sesi autentikasi diperlukan.');
  }

  const session = (db.data.authSessions || []).find(
    (item) => item.tokenHash === hashToken(token),
  );

  if (!session || new Date(session.expiresAt).getTime() <= Date.now()) {
    if (optional) return null;
    throw new HttpError(401, 'Sesi tidak valid atau telah berakhir.');
  }

  const user = (db.data.users || []).find(
    (item) => String(item.id) === String(session.userId),
  );

  if (!user) {
    if (optional) return null;
    throw new HttpError(401, 'Akun untuk sesi ini tidak ditemukan.');
  }
  if (user.status !== 'Aktif') {
    throw new HttpError(403, `Akun berstatus '${user.status}' dan tidak dapat mengakses fitur ini.`);
  }

  return user;
}

export function requireAuth(req, res, next) {
  try {
    req.authUser = authenticateRequest(req);
    next();
  } catch (error) {
    next(error);
  }
}

export function requireRoles(...roles) {
  return (req, res, next) => {
    try {
      const user = req.authUser || authenticateRequest(req);
      if (!roles.includes(user.role)) {
        throw new HttpError(
          403,
          `Akses ditolak. Fitur ini hanya tersedia untuk role ${roles.join(' / ')}.`,
        );
      }
      req.authUser = user;
      next();
    } catch (error) {
      next(error);
    }
  };
}

export function revokeSession(req) {
  const token = bearerToken(req);
  if (!token) return false;
  const tokenHash = hashToken(token);
  let removed = false;
  db.update((data) => {
    const before = (data.authSessions || []).length;
    data.authSessions = (data.authSessions || []).filter(
      (session) => session.tokenHash !== tokenHash,
    );
    removed = data.authSessions.length !== before;
  });
  return removed;
}
