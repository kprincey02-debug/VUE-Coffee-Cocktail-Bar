import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Mapped internal account for VUÉ Admin User ID 12345
const ADMIN_USER_ID = '12345';
const ADMIN_INTERNAL_ACCOUNT = 'admin-12345@vue.internal';
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;
const SESSION_TTL_MS = 4 * 60 * 60 * 1000;
const MIN_PASSWORD_LENGTH = 8;

const DATA_DIR = path.resolve(__dirname, '.data');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const AUTH_STORE_PATH = path.resolve(DATA_DIR, 'admin-auth.json');
const CMS_STORE_PATH = path.resolve(DATA_DIR, 'cms-store.json');
const VERSIONS_STORE_PATH = path.resolve(DATA_DIR, 'cms-versions.json');
const ENQUIRIES_STORE_PATH = path.resolve(DATA_DIR, 'enquiries.json');

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const MAX_VERSIONS = 25;
const MAX_ENQUIRIES = 500;
const SAFE_UPLOAD_FILENAME_RE = /^[a-f0-9-]+\.(jpg|png|webp)$/;
const SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

interface StoredAuthState {
  userId: string;
  internalAccount: string;
  passwordHash: string | null;
  passwordSalt: string | null;
  mustChangePassword: boolean;
  envTempConsumedFingerprint: string | null;
  failedAttempts: number;
  lockedUntil: number | null;
  updatedAt: string;
  claimedAt: string | null;
}

interface SessionRecord {
  token: string;
  userId: string;
  internalAccount: string;
  role: 'admin';
  mustChangePassword: boolean;
  expiresAt: number;
}

interface StoredVersion {
  id: string;
  label: string;
  createdAt: string;
  content: Record<string, unknown>;
}

interface StoredEnquiry {
  id: string;
  name: string;
  phone: string;
  date: string;
  time: string;
  guests: string;
  occasion: string;
  message: string;
  status: 'new' | 'confirmed' | 'completed' | 'cancelled';
  createdAt: string;
}

interface AuthenticatedRequest extends Request {
  adminSession?: SessionRecord;
}

const sessions = new Map<string, SessionRecord>();

function ensureDir(dirPath: string): void {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function readJsonFile<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJsonAtomic(filePath: string, data: unknown): void {
  ensureDir(DATA_DIR);
  const tmpPath = path.resolve(
    DATA_DIR,
    `${path.basename(filePath)}.${crypto.randomBytes(6).toString('hex')}.tmp`
  );
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), { mode: 0o600 });
  fs.renameSync(tmpPath, filePath);
}

function defaultAuthState(): StoredAuthState {
  return {
    userId: ADMIN_USER_ID,
    internalAccount: ADMIN_INTERNAL_ACCOUNT,
    passwordHash: null,
    passwordSalt: null,
    mustChangePassword: false,
    envTempConsumedFingerprint: null,
    failedAttempts: 0,
    lockedUntil: null,
    updatedAt: new Date().toISOString(),
    claimedAt: null,
  };
}

function readAuthState(): StoredAuthState {
  const parsed = readJsonFile<Partial<StoredAuthState>>(AUTH_STORE_PATH, {});
  return { ...defaultAuthState(), ...parsed };
}

function writeAuthState(state: StoredAuthState): void {
  writeJsonAtomic(AUTH_STORE_PATH, { ...state, updatedAt: new Date().toISOString() });
}

function hashPassword(password: string, saltHex?: string): { hash: string; salt: string } {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash: derived, salt };
}

function verifyPasswordHash(password: string, expectedHash: string, salt: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function verifyPlainSecret(candidate: string, expected: string): boolean {
  const a = crypto.createHash('sha256').update(candidate).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

function getEnvTempPassword(): string {
  const val = process.env.ADMIN_TEMP_PASSWORD;
  return typeof val === 'string' ? val.trim() : '';
}

function fingerprintSecret(secret: string): string {
  return crypto.createHash('sha256').update(`vue-temp:${secret}`).digest('hex');
}

function pruneExpiredSessions(): void {
  const now = Date.now();
  for (const [token, session] of sessions.entries()) {
    if (session.expiresAt <= now) {
      sessions.delete(token);
    }
  }
}

function createSession(mustChangePassword: boolean): SessionRecord {
  pruneExpiredSessions();
  const token = crypto.randomBytes(32).toString('hex');
  const record: SessionRecord = {
    token,
    userId: ADMIN_USER_ID,
    internalAccount: ADMIN_INTERNAL_ACCOUNT,
    role: 'admin',
    mustChangePassword,
    expiresAt: Date.now() + SESSION_TTL_MS,
  };
  sessions.set(token, record);
  return record;
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || typeof header !== 'string') return null;
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token.length >= 32 ? token : null;
}

function requireAdminAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  pruneExpiredSessions();
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  const session = sessions.get(token);
  if (!session || session.expiresAt <= Date.now()) {
    if (session) sessions.delete(token);
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
    return;
  }
  req.adminSession = session;
  next();
}

function requirePasswordChanged(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (req.adminSession?.mustChangePassword) {
    res.status(403).json({ error: 'Please change your temporary password first.' });
    return;
  }
  next();
}

function isLockedOut(state: StoredAuthState): number {
  if (!state.lockedUntil) return 0;
  const remainingMs = state.lockedUntil - Date.now();
  return remainingMs > 0 ? remainingMs : 0;
}

function registerFailedAttempt(state: StoredAuthState): {
  locked: boolean;
  remainingMs: number;
  attemptsLeft: number;
} {
  const nextAttempts = (state.failedAttempts || 0) + 1;
  if (nextAttempts >= MAX_FAILED_ATTEMPTS) {
    state.failedAttempts = 0;
    state.lockedUntil = Date.now() + LOCKOUT_MS;
    writeAuthState(state);
    return { locked: true, remainingMs: LOCKOUT_MS, attemptsLeft: 0 };
  }
  state.failedAttempts = nextAttempts;
  writeAuthState(state);
  return { locked: false, remainingMs: 0, attemptsLeft: MAX_FAILED_ATTEMPTS - nextAttempts };
}

function isValidNewPassword(password: unknown): password is string {
  return typeof password === 'string' && password.length >= MIN_PASSWORD_LENGTH && password.length <= 128;
}

function sanitizeString(value: unknown, maxLen: number): string {
  return typeof value === 'string' ? value.trim().slice(0, maxLen) : '';
}

function detectImageExtension(buf: Buffer): 'jpg' | 'png' | 'webp' | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'png';
  }
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

function filterPublicContent(raw: Record<string, unknown>): Record<string, unknown> {
  const menuCategories = Array.isArray(raw.menuCategories)
    ? raw.menuCategories.filter(
        (c) => typeof c === 'object' && c !== null && !(c as { hidden?: boolean }).hidden
      )
    : [];
  const menuItems = Array.isArray(raw.menuItems)
    ? raw.menuItems.filter(
        (i) => typeof i === 'object' && i !== null && !(i as { hidden?: boolean }).hidden
      )
    : [];
  const galleryPhotos = Array.isArray(raw.galleryPhotos)
    ? raw.galleryPhotos.filter(
        (p) => typeof p === 'object' && p !== null && !(p as { hidden?: boolean }).hidden
      )
    : [];

  return {
    ...raw,
    menuCategories,
    menuItems,
    galleryPhotos,
  };
}

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

const URL_FIELD_KEYS = new Set([
  'logoSrc',
  'backgroundImage',
  'primaryCtaHref',
  'secondaryCtaHref',
  'introImage',
  'imageSrc',
  'image',
  'src',
  'whatsappUrl',
  'orderUrl',
  'instagramUrl',
  'facebookUrl',
]);

function isSafeCmsUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  if (trimmed.startsWith('#')) return true;
  if (/^(https?:|mailto:|tel:)/i.test(trimmed)) return true;
  return false;
}

function sanitizeCmsUrls(node: unknown): unknown {
  if (Array.isArray(node)) {
    return node.map((item) => sanitizeCmsUrls(item));
  }
  if (!isPlainObject(node)) {
    return node;
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(node)) {
    if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
    if (URL_FIELD_KEYS.has(k) && typeof v === 'string') {
      out[k] = isSafeCmsUrl(v) ? v.trim() : '';
    } else {
      out[k] = sanitizeCmsUrls(v);
    }
  }
  return out;
}

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  ensureDir(DATA_DIR);
  ensureDir(UPLOADS_DIR);

  // Larger JSON parsers strictly scoped to admin upload/content routes
  const largeJson = express.json({ limit: '8mb' });
  const defaultJson = express.json({ limit: '64kb' });

  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });

  // Safe serving of uploaded images from .data/uploads/
  app.get('/uploads/:filename', (req, res) => {
    const filename = String(req.params.filename || '');
    if (!SAFE_UPLOAD_FILENAME_RE.test(filename)) {
      res.status(404).end();
      return;
    }
    const resolved = path.resolve(UPLOADS_DIR, filename);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(403).end();
      return;
    }
    if (!fs.existsSync(resolved)) {
      res.status(404).end();
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.sendFile(resolved);
  });

  // ---------- Public API ----------
  app.get('/api/content', (_req, res) => {
    const stored = readJsonFile<Record<string, unknown> | null>(CMS_STORE_PATH, null);
    if (!stored || !isPlainObject(stored)) {
      res.json({ exists: false, content: null });
      return;
    }
    res.json({ exists: true, content: filterPublicContent(stored) });
  });

  app.post('/api/enquiries', defaultJson, (req, res) => {
    const body = isPlainObject(req.body) ? req.body : {};
    const name = sanitizeString(body.name, 120);
    const phone = sanitizeString(body.phone, 24);
    const date = sanitizeString(body.date, 16);
    const time = sanitizeString(body.time, 20);
    const guests = sanitizeString(body.guests, 30);
    const occasion = sanitizeString(body.occasion, 60);
    const message = sanitizeString(body.message, 1000);

    if (!name || !phone || !date) {
      res.status(400).json({ error: 'Name, phone, and date are required.' });
      return;
    }
    if (!/^[+\d\s\-()]{7,24}$/.test(phone)) {
      res.status(400).json({ error: 'Please provide a valid phone number.' });
      return;
    }

    const enquiries = readJsonFile<StoredEnquiry[]>(ENQUIRIES_STORE_PATH, []);
    const nextEnquiry: StoredEnquiry = {
      id: `enq-${crypto.randomUUID()}`,
      name,
      phone,
      date,
      time: time || '7:30 PM',
      guests: guests || '2 Guests',
      occasion: occasion || 'Regular Visit',
      message,
      status: 'new',
      createdAt: new Date().toISOString(),
    };
    const nextList = [nextEnquiry, ...enquiries].slice(0, MAX_ENQUIRIES);
    writeJsonAtomic(ENQUIRIES_STORE_PATH, nextList);
    res.status(201).json({ success: true, id: nextEnquiry.id });
  });

  // ---------- Admin Auth Routes ----------
  app.get('/api/admin/status', (_req, res) => {
    const state = readAuthState();
    const envTemp = getEnvTempPassword();
    const hasEnvTemp = envTemp.length > 0;
    const envTempActive =
      hasEnvTemp && state.envTempConsumedFingerprint !== fingerprintSecret(envTemp);
    const hasSavedPassword = Boolean(state.passwordHash && state.passwordSalt);
    const needsSetup = !hasEnvTemp && !hasSavedPassword;
    const lockRemainingMs = isLockedOut(state);

    res.json({
      needsSetup,
      usingTempPassword: envTempActive,
      locked: lockRemainingMs > 0,
      lockRemainingSeconds: Math.ceil(lockRemainingMs / 1000),
      expectedUserIdHint: 'Admin User ID is required',
      minPasswordLength: MIN_PASSWORD_LENGTH,
    });
  });

  app.post('/api/admin/claim', defaultJson, (req, res) => {
    const state = readAuthState();
    const envTemp = getEnvTempPassword();
    if (envTemp.length > 0) {
      res.status(409).json({
        error: 'A temporary password secret is already configured. Please sign in instead.',
      });
      return;
    }
    if (state.passwordHash && state.passwordSalt) {
      res.status(409).json({
        error: 'Admin password is already set up. Please sign in.',
      });
      return;
    }

    const body = isPlainObject(req.body) ? req.body : {};
    const userId = typeof body.userId === 'string' ? body.userId.trim() : '';
    if (userId !== ADMIN_USER_ID) {
      res.status(400).json({ error: 'Invalid Admin User ID.' });
      return;
    }
    if (!isValidNewPassword(body.newPassword)) {
      res.status(400).json({
        error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`,
      });
      return;
    }
    if (body.confirmPassword !== body.newPassword) {
      res.status(400).json({
        error: 'Passwords do not match.',
      });
      return;
    }

    const { hash, salt } = hashPassword(body.newPassword);
    state.passwordHash = hash;
    state.passwordSalt = salt;
    state.mustChangePassword = false;
    state.failedAttempts = 0;
    state.lockedUntil = null;
    state.claimedAt = new Date().toISOString();
    writeAuthState(state);

    const session = createSession(false);
    res.status(201).json({
      token: session.token,
      user: {
        userId: session.userId,
        internalAccount: session.internalAccount,
        role: session.role,
        mustChangePassword: false,
      },
    });
  });

  app.post('/api/admin/login', defaultJson, (req, res) => {
    const state = readAuthState();
    const lockRemainingMs = isLockedOut(state);
    if (lockRemainingMs > 0) {
      const minutes = Math.ceil(lockRemainingMs / 60000);
      res.status(429).json({
        error: `Too many wrong attempts. Locked for ${minutes} min.`,
        locked: true,
        lockRemainingSeconds: Math.ceil(lockRemainingMs / 1000),
      });
      return;
    }

    const body = isPlainObject(req.body) ? req.body : {};
    const userId = typeof body.userId === 'string' ? body.userId.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!userId || !password) {
      res.status(400).json({
        error: 'Please enter both User ID and Password.',
      });
      return;
    }

    const envTemp = getEnvTempPassword();
    const hasSavedPassword = Boolean(state.passwordHash && state.passwordSalt);
    if (!envTemp && !hasSavedPassword) {
      res.status(409).json({
        error: 'First-time setup required. Please create your admin password.',
        needsSetup: true,
      });
      return;
    }

    const userIdMatches = userId === ADMIN_USER_ID;
    let passwordMatches = false;
    let requiresChange = false;

    if (userIdMatches) {
      const envFingerprint = envTemp ? fingerprintSecret(envTemp) : null;
      const envTempActive = Boolean(envTemp && state.envTempConsumedFingerprint !== envFingerprint);

      if (envTempActive && verifyPlainSecret(password, envTemp)) {
        passwordMatches = true;
        requiresChange = true;
      } else if (hasSavedPassword && state.passwordHash && state.passwordSalt) {
        if (verifyPasswordHash(password, state.passwordHash, state.passwordSalt)) {
          passwordMatches = true;
          requiresChange = state.mustChangePassword;
        }
      }
    }

    if (!passwordMatches) {
      const outcome = registerFailedAttempt(state);
      if (outcome.locked) {
        res.status(429).json({
          error: 'Too many wrong attempts. Account locked for 15 minutes.',
          locked: true,
          lockRemainingSeconds: Math.ceil(outcome.remainingMs / 1000),
        });
        return;
      }
      res.status(401).json({
        error: `Wrong User ID or Password (${outcome.attemptsLeft} attempts left).`,
        attemptsLeft: outcome.attemptsLeft,
      });
      return;
    }

    state.failedAttempts = 0;
    state.lockedUntil = null;
    if (requiresChange) {
      state.mustChangePassword = true;
    }
    writeAuthState(state);

    const session = createSession(requiresChange);
    res.json({
      token: session.token,
      user: {
        userId: session.userId,
        internalAccount: session.internalAccount,
        role: session.role,
        mustChangePassword: session.mustChangePassword,
      },
    });
  });

  app.get('/api/admin/me', requireAdminAuth, (req: AuthenticatedRequest, res) => {
    const session = req.adminSession!;
    res.json({
      user: {
        userId: session.userId,
        internalAccount: session.internalAccount,
        role: session.role,
        mustChangePassword: session.mustChangePassword,
      },
    });
  });

  app.post('/api/admin/change-password', defaultJson, requireAdminAuth, (req: AuthenticatedRequest, res) => {
    const session = req.adminSession!;
    const state = readAuthState();
    const body = isPlainObject(req.body) ? req.body : {};

    if (!isValidNewPassword(body.newPassword)) {
      res.status(400).json({
        error: `New password must be at least ${MIN_PASSWORD_LENGTH} characters.`,
      });
      return;
    }
    if (body.confirmPassword !== body.newPassword) {
      res.status(400).json({ error: 'Passwords do not match.' });
      return;
    }

    const envTemp = getEnvTempPassword();
    if (envTemp && verifyPlainSecret(body.newPassword, envTemp)) {
      res.status(400).json({
        error: 'Please choose a different password from the temporary password.',
      });
      return;
    }

    if (!session.mustChangePassword) {
      const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
      if (!currentPassword) {
        res.status(400).json({ error: 'Please enter your current password.' });
        return;
      }
      const validCurrent =
        Boolean(state.passwordHash && state.passwordSalt) &&
        verifyPasswordHash(currentPassword, state.passwordHash!, state.passwordSalt!);
      if (!validCurrent) {
        res.status(401).json({ error: 'Current password is incorrect.' });
        return;
      }
    }

    const { hash, salt } = hashPassword(body.newPassword);
    state.passwordHash = hash;
    state.passwordSalt = salt;
    state.mustChangePassword = false;
    state.failedAttempts = 0;
    state.lockedUntil = null;
    if (envTemp) {
      state.envTempConsumedFingerprint = fingerprintSecret(envTemp);
    }
    writeAuthState(state);

    const currentToken = session.token;
    for (const key of sessions.keys()) {
      if (key !== currentToken) sessions.delete(key);
    }
    session.mustChangePassword = false;
    session.expiresAt = Date.now() + SESSION_TTL_MS;

    res.json({
      success: true,
      user: {
        userId: session.userId,
        internalAccount: session.internalAccount,
        role: session.role,
        mustChangePassword: false,
      },
    });
  });

  app.post('/api/admin/logout', (req, res) => {
    const token = extractBearerToken(req);
    if (token) sessions.delete(token);
    res.json({ success: true });
  });

  // ---------- Protected Admin CMS Routes ----------
  app.get('/api/admin/content', requireAdminAuth, requirePasswordChanged, (_req, res) => {
    const stored = readJsonFile<Record<string, unknown> | null>(CMS_STORE_PATH, null);
    const versions = readJsonFile<StoredVersion[]>(VERSIONS_STORE_PATH, []).map((v) => ({
      id: v.id,
      label: v.label,
      createdAt: v.createdAt,
    }));
    res.json({ exists: Boolean(stored), content: stored, versions });
  });

  app.put('/api/admin/content', largeJson, requireAdminAuth, requirePasswordChanged, (req, res) => {
    const body = isPlainObject(req.body) ? req.body : {};
    const content = body.content;
    const label = sanitizeString(body.label, 120) || 'Saved changes';

    if (!isPlainObject(content)) {
      res.status(400).json({ error: 'Invalid content payload.' });
      return;
    }

    const requiredKeys = [
      'design',
      'businessInfo',
      'hero',
      'about',
      'pages',
      'seo',
      'menuCategories',
      'menuItems',
      'galleryPhotos',
    ];
    for (const key of requiredKeys) {
      if (!(key in content)) {
        res.status(400).json({ error: `Missing required section: ${key}` });
        return;
      }
    }

    const sanitized = sanitizeCmsUrls(content) as Record<string, unknown>;
    const stampedContent: Record<string, unknown> = {
      ...sanitized,
      updatedAt: new Date().toISOString(),
    };

    // Snapshot previous saved state (or first save) into version history
    const versions = readJsonFile<StoredVersion[]>(VERSIONS_STORE_PATH, []);
    const nextVersion: StoredVersion = {
      id: `ver-${crypto.randomUUID()}`,
      label,
      createdAt: new Date().toISOString(),
      content: stampedContent,
    };
    writeJsonAtomic(VERSIONS_STORE_PATH, [nextVersion, ...versions].slice(0, MAX_VERSIONS));
    writeJsonAtomic(CMS_STORE_PATH, stampedContent);

    res.json({
      success: true,
      content: stampedContent,
      versions: [nextVersion, ...versions].slice(0, MAX_VERSIONS).map((v) => ({
        id: v.id,
        label: v.label,
        createdAt: v.createdAt,
      })),
    });
  });

  app.post(
    '/api/admin/restore/:versionId',
    defaultJson,
    requireAdminAuth,
    requirePasswordChanged,
    (req, res) => {
      const versionId = sanitizeString(req.params.versionId, 128);
      if (!SAFE_ID_RE.test(versionId)) {
        res.status(400).json({ error: 'Invalid version ID.' });
        return;
      }
      const versions = readJsonFile<StoredVersion[]>(VERSIONS_STORE_PATH, []);
      const match = versions.find((v) => v.id === versionId);
      if (!match) {
        res.status(404).json({ error: 'Version not found.' });
        return;
      }
      const restored: Record<string, unknown> = {
        ...match.content,
        updatedAt: new Date().toISOString(),
      };
      writeJsonAtomic(CMS_STORE_PATH, restored);
      res.json({ success: true, content: restored });
    }
  );

  app.post(
    '/api/admin/upload',
    largeJson,
    requireAdminAuth,
    requirePasswordChanged,
    (req, res) => {
      const body = isPlainObject(req.body) ? req.body : {};
      const dataUrl = typeof body.dataUrl === 'string' ? body.dataUrl : '';
      const match = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
      if (!match) {
        res.status(400).json({ error: 'Invalid image format. Use JPG, PNG, or WebP.' });
        return;
      }

      const buf = Buffer.from(match[2], 'base64');
      if (buf.length === 0 || buf.length > MAX_UPLOAD_BYTES) {
        res.status(400).json({ error: 'Image must be smaller than 5 MB.' });
        return;
      }

      const ext = detectImageExtension(buf);
      if (!ext) {
        res.status(400).json({ error: 'File contents do not match a valid image.' });
        return;
      }

      ensureDir(UPLOADS_DIR);
      const filename = `${crypto.randomUUID()}.${ext}`;
      const targetPath = path.resolve(UPLOADS_DIR, filename);
      if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid upload destination.' });
        return;
      }

      fs.writeFileSync(targetPath, buf, { mode: 0o644 });
      res.status(201).json({ url: `/uploads/${filename}`, sizeBytes: buf.length });
    }
  );

  app.get('/api/admin/enquiries', requireAdminAuth, requirePasswordChanged, (_req, res) => {
    const enquiries = readJsonFile<StoredEnquiry[]>(ENQUIRIES_STORE_PATH, []);
    res.json({ enquiries });
  });

  app.patch(
    '/api/admin/enquiries/:id',
    defaultJson,
    requireAdminAuth,
    requirePasswordChanged,
    (req, res) => {
      const id = sanitizeString(req.params.id, 128);
      if (!SAFE_ID_RE.test(id)) {
        res.status(400).json({ error: 'Invalid enquiry ID.' });
        return;
      }
      const body = isPlainObject(req.body) ? req.body : {};
      const status = body.status;
      if (
        status !== 'new' &&
        status !== 'confirmed' &&
        status !== 'completed' &&
        status !== 'cancelled'
      ) {
        res.status(400).json({ error: 'Invalid status value.' });
        return;
      }
      const enquiries = readJsonFile<StoredEnquiry[]>(ENQUIRIES_STORE_PATH, []);
      const idx = enquiries.findIndex((item) => item.id === id);
      if (idx === -1) {
        res.status(404).json({ error: 'Enquiry not found.' });
        return;
      }
      enquiries[idx] = { ...enquiries[idx], status };
      writeJsonAtomic(ENQUIRIES_STORE_PATH, enquiries);
      res.json({ success: true, enquiry: enquiries[idx] });
    }
  );

  app.delete(
    '/api/admin/enquiries/:id',
    requireAdminAuth,
    requirePasswordChanged,
    (req, res) => {
      const id = sanitizeString(req.params.id, 128);
      if (!SAFE_ID_RE.test(id)) {
        res.status(400).json({ error: 'Invalid enquiry ID.' });
        return;
      }
      const enquiries = readJsonFile<StoredEnquiry[]>(ENQUIRIES_STORE_PATH, []);
      const filtered = enquiries.filter((item) => item.id !== id);
      if (filtered.length === enquiries.length) {
        res.status(404).json({ error: 'Enquiry not found.' });
        return;
      }
      writeJsonAtomic(ENQUIRIES_STORE_PATH, filtered);
      res.json({ success: true });
    }
  );

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VUÉ server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start VUÉ server:', err);
  process.exit(1);
});
