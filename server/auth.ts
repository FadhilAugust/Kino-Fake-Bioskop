import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { type Request, type Response } from 'express';

export type UserRole = 'user' | 'admin';

export interface SafeUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

interface StoredAccount extends SafeUser {
  salt: string;
  hash: string;
  createdAt: string;
}

interface AuthStoreData {
  accounts: StoredAccount[];
}

interface TokenPayload {
  sub: string;
  name: string;
  email: string;
  role: UserRole;
  exp: number;
}

const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
const SESSION_SECRET =
  (process.env.SESSION_SECRET || '').trim() || crypto.randomBytes(32).toString('hex');

const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_PATH = path.resolve(DATA_DIR, 'auth-store.json');
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Simple in-memory rate limiter for auth endpoints (max 25 requests / 15 min per IP)
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const existing = rateBuckets.get(ip);
  if (!existing || now > existing.resetAt) {
    rateBuckets.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
    return true;
  }
  if (existing.count >= 25) return false;
  existing.count += 1;
  return true;
}

function getEnvAdminCredentials(): { email: string; password: string } | null {
  const password = (process.env.ADMIN_PASSWORD || '').trim();
  if (!password) return null;
  const email = ((process.env.ADMIN_EMAIL || '').trim() || 'admin@kino.id').toLowerCase();
  return { email, password };
}

function readStore(): AuthStoreData {
  try {
    if (!fs.existsSync(STORE_PATH)) {
      return { accounts: [] };
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<AuthStoreData>;
    return {
      accounts: Array.isArray(parsed.accounts) ? parsed.accounts : [],
    };
  } catch {
    return { accounts: [] };
  }
}

function writeStore(data: AuthStoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), { mode: 0o600 });
  fs.renameSync(tmpPath, STORE_PATH);
}

function hashPassword(password: string, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

function verifyPassword(password: string, salt: string, expectedHex: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function timingSafeTextEqual(a: string, b: string): boolean {
  const bufA = crypto.createHash('sha256').update(a).digest();
  const bufB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(bufA, bufB);
}

function signToken(user: SafeUser): string {
  const payload: TokenPayload = {
    sub: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyToken(token: string): SafeUser | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as TokenPayload;
    if (!payload || Date.now() > payload.exp) return null;
    if (payload.role !== 'admin' && payload.role !== 'user') return null;
    return {
      id: payload.sub,
      name: payload.name,
      email: payload.email,
      role: payload.role,
    };
  } catch {
    return null;
  }
}

function getBearerUser(req: Request): SafeUser | null {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  const token = auth.slice(7).trim();
  if (!token) return null;
  return verifyToken(token);
}

function toSafeUser(account: StoredAccount): SafeUser {
  return {
    id: account.id,
    name: account.name,
    email: account.email,
    role: account.role,
  };
}

function isAdminConfigured(store: AuthStoreData): boolean {
  if (getEnvAdminCredentials()) return true;
  return store.accounts.some((acc) => acc.role === 'admin');
}

export function handleAuthStatus(_req: Request, res: Response): void {
  const store = readStore();
  res.json({
    adminConfigured: isAdminConfigured(store),
    envAdminActive: Boolean(getEnvAdminCredentials()),
  });
}

let setupLock = false;

export function handleAdminSetup(req: Request, res: Response): void {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  if (!checkRateLimit(ip)) {
    res.status(429).json({ error: 'Terlalu banyak percobaan. Coba lagi nanti.' });
    return;
  }

  if (setupLock) {
    res.status(409).json({ error: 'Setup admin sedang diproses.' });
    return;
  }

  setupLock = true;
  try {
    const store = readStore();
    if (isAdminConfigured(store)) {
      res.status(409).json({
        error: 'Akun admin sudah dikonfigurasi. Silakan masuk melalui halaman Login.',
      });
      return;
    }

    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email =
      typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password =
      typeof req.body?.password === 'string' ? req.body.password : '';

    if (name.length < 2 || name.length > 60) {
      res.status(400).json({ error: 'Nama admin harus 2–60 karakter.' });
      return;
    }
    if (!EMAIL_RE.test(email)) {
      res.status(400).json({ error: 'Format email tidak valid.' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password minimal 6 karakter.' });
      return;
    }

    if (store.accounts.some((a) => a.email === email)) {
      res.status(409).json({ error: 'Email sudah terdaftar sebagai akun lain.' });
      return;
    }

    const { salt, hash } = hashPassword(password);
    const adminAccount: StoredAccount = {
      id: `admin-${crypto.randomUUID()}`,
      name,
      email,
      role: 'admin',
      salt,
      hash,
      createdAt: new Date().toISOString(),
    };

    store.accounts.push(adminAccount);
    writeStore(store);

    const safe = toSafeUser(adminAccount);
    res.status(201).json({
      token: signToken(safe),
      user: safe,
    });
  } finally {
    setupLock = false;
  }
}

export function handleRegister(req: Request, res: Response): void {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  if (!checkRateLimit(ip)) {
    res.status(429).json({ error: 'Terlalu banyak percobaan. Coba lagi nanti.' });
    return;
  }

  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const email =
    typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (name.length < 2 || name.length > 60) {
    res.status(400).json({ error: 'Nama lengkap harus 2–60 karakter.' });
    return;
  }
  if (!EMAIL_RE.test(email)) {
    res.status(400).json({ error: 'Format email tidak valid.' });
    return;
  }
  if (password.length < 6 || password.length > 128) {
    res.status(400).json({ error: 'Password minimal 6 karakter.' });
    return;
  }

  const envAdmin = getEnvAdminCredentials();
  const store = readStore();

  if (
    (envAdmin && envAdmin.email === email) ||
    store.accounts.some((a) => a.email === email)
  ) {
    res.status(409).json({ error: 'Email sudah terdaftar. Silakan login.' });
    return;
  }

  const { salt, hash } = hashPassword(password);
  const newUser: StoredAccount = {
    id: `user-${crypto.randomUUID()}`,
    name,
    email,
    role: 'user',
    salt,
    hash,
    createdAt: new Date().toISOString(),
  };

  store.accounts.push(newUser);
  writeStore(store);

  const safe = toSafeUser(newUser);
  res.status(201).json({
    token: signToken(safe),
    user: safe,
  });
}

export function handleLogin(req: Request, res: Response): void {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  if (!checkRateLimit(ip)) {
    res.status(429).json({ error: 'Terlalu banyak percobaan. Coba lagi nanti.' });
    return;
  }

  const email =
    typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!email || !password) {
    res.status(400).json({ error: 'Masukkan email dan password.' });
    return;
  }

  // Configured env admin credentials always take precedence
  const envAdmin = getEnvAdminCredentials();
  if (
    envAdmin &&
    timingSafeTextEqual(email, envAdmin.email) &&
    timingSafeTextEqual(password, envAdmin.password)
  ) {
    const safe: SafeUser = {
      id: 'env-admin',
      name: 'KINO Admin',
      email: envAdmin.email,
      role: 'admin',
    };
    res.json({
      token: signToken(safe),
      user: safe,
    });
    return;
  }

  const store = readStore();
  const matched = store.accounts.find((a) => a.email === email);

  if (!matched || !verifyPassword(password, matched.salt, matched.hash)) {
    res.status(401).json({ error: 'Email atau password salah.' });
    return;
  }

  // If env admin is configured, disable claimed fallback admin logins
  if (envAdmin && matched.role === 'admin') {
    res.status(401).json({ error: 'Email atau password salah.' });
    return;
  }

  const safe = toSafeUser(matched);
  res.json({
    token: signToken(safe),
    user: safe,
  });
}

export function handleMe(req: Request, res: Response): void {
  const user = getBearerUser(req);
  if (!user) {
    res.status(401).json({ error: 'Sesi tidak valid atau telah berakhir.' });
    return;
  }
  res.json({ user });
}
