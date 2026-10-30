import crypto from 'crypto';

// Dynamic server-side secret (persists across runtime)
const SERVER_SECRET = process.env.SESSION_SECRET || 'samar-secure-salt-2026-production-token-secret-key';

// -------------------------------------------------------------
// 1. Timing-Safe PIN Comparison (Prevents Timing Attacks)
// -------------------------------------------------------------
export function safeComparePins(inputPin: string, targetPin: string): boolean {
  if (typeof inputPin !== 'string' || typeof targetPin !== 'string') {
    return false;
  }
  // Use SHA-256 digests to ensure fixed byte lengths for crypto.timingSafeEqual
  const hashA = crypto.createHash('sha256').update(inputPin.trim()).digest();
  const hashB = crypto.createHash('sha256').update(targetPin.trim()).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

// -------------------------------------------------------------
// 2. Anti-Brute-Force Rate Limiting (Memory Cache with Auto-Expiry)
// -------------------------------------------------------------
interface AttemptRecord {
  failedCount: number;
  firstAttemptAt: number;
  lockedUntil: number;
}

const loginAttempts = new Map<string, AttemptRecord>();
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 5 * 60 * 1000; // 5-minute window
const LOCKOUT_MS = 60 * 1000;     // 60-second penalty lockout

export function checkRateLimit(ipOrId: string): {
  allowed: boolean;
  remainingAttempts: number;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  const record = loginAttempts.get(ipOrId);

  if (!record) {
    return { allowed: true, remainingAttempts: MAX_ATTEMPTS, retryAfterSeconds: 0 };
  }

  // Check if currently locked out
  if (record.lockedUntil > now) {
    const retryAfterSeconds = Math.ceil((record.lockedUntil - now) / 1000);
    return { allowed: false, remainingAttempts: 0, retryAfterSeconds };
  }

  // Check if window expired
  if (now - record.firstAttemptAt > WINDOW_MS) {
    loginAttempts.delete(ipOrId);
    return { allowed: true, remainingAttempts: MAX_ATTEMPTS, retryAfterSeconds: 0 };
  }

  const remaining = Math.max(0, MAX_ATTEMPTS - record.failedCount);
  return { allowed: remaining > 0, remainingAttempts: remaining, retryAfterSeconds: 0 };
}

export function recordFailedAttempt(ipOrId: string): {
  remainingAttempts: number;
  locked: boolean;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  let record = loginAttempts.get(ipOrId);

  if (!record || now - record.firstAttemptAt > WINDOW_MS) {
    record = {
      failedCount: 1,
      firstAttemptAt: now,
      lockedUntil: 0,
    };
  } else {
    record.failedCount += 1;
  }

  let locked = false;
  let retryAfterSeconds = 0;

  if (record.failedCount >= MAX_ATTEMPTS) {
    record.lockedUntil = now + LOCKOUT_MS;
    locked = true;
    retryAfterSeconds = Math.ceil(LOCKOUT_MS / 1000);
  }

  loginAttempts.set(ipOrId, record);
  const remaining = Math.max(0, MAX_ATTEMPTS - record.failedCount);

  return { remainingAttempts: remaining, locked, retryAfterSeconds };
}

export function clearRateLimit(ipOrId: string): void {
  loginAttempts.delete(ipOrId);
}

// -------------------------------------------------------------
// 3. Cryptographic HMAC-SHA256 Session Tokens
// -------------------------------------------------------------
export interface SessionPayload {
  id: string;
  role: 'admin' | 'salesperson' | 'distributor';
  hq?: string;
  name?: string;
  exp: number;
}

export function createSessionToken(
  payload: Omit<SessionPayload, 'exp'>,
  expiresInSeconds: number = 7 * 24 * 3600 // 7 days
): string {
  const exp = Math.floor(Date.now() / 1000) + expiresInSeconds;
  const fullPayload: SessionPayload = { ...payload, exp };
  const json = JSON.stringify(fullPayload);
  const base64Data = Buffer.from(json, 'utf8').toString('base64url');
  
  const signature = crypto
    .createHmac('sha256', SERVER_SECRET)
    .update(base64Data)
    .digest('base64url');

  return `${base64Data}.${signature}`;
}

export function verifySessionToken(token: string | null | undefined): SessionPayload | null {
  if (!token || typeof token !== 'string') return null;

  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [base64Data, providedSignature] = parts;

  // Verify signature using timing-safe comparison
  const expectedSignature = crypto
    .createHmac('sha256', SERVER_SECRET)
    .update(base64Data)
    .digest('base64url');

  const sigBufferA = Buffer.from(providedSignature);
  const sigBufferB = Buffer.from(expectedSignature);

  if (sigBufferA.length !== sigBufferB.length) return null;
  if (!crypto.timingSafeEqual(sigBufferA, sigBufferB)) return null;

  try {
    const json = Buffer.from(base64Data, 'base64url').toString('utf8');
    const payload: SessionPayload = JSON.parse(json);

    // Verify expiration
    const now = Math.floor(Date.now() / 1000);
    if (payload.exp && payload.exp < now) {
      return null; // Expired
    }

    return payload;
  } catch {
    return null;
  }
}

// -------------------------------------------------------------
// 4. Input Sanitization & Format Validation
// -------------------------------------------------------------
export function sanitizeText(val: unknown): string {
  if (typeof val !== 'string') return '';
  return val
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '') // Strip script tags
    .replace(/<[^>]+>/g, '') // Strip HTML tags
    .trim();
}

export function isValid6DigitPin(pin: unknown): boolean {
  if (typeof pin !== 'string') return false;
  return /^\d{6}$/.test(pin.trim());
}

export function extractClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  const realIp = request.headers.get('x-real-ip');
  if (realIp) {
    return realIp.trim();
  }
  return '127.0.0.1';
}
