import crypto from 'crypto';
import { getDb, saveDb, BlockedIpRecord } from '@/lib/db';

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
// 2. Anti-Brute-Force & Permanent Block Security System
// -------------------------------------------------------------
// Thresholds:
// - 5 wrong PINs -> 1-minute (60s) temporary lockout
// - After 1-minute lockout expires -> auto-unlocks for attempts 6-10
// - 10 wrong PINs -> PERMANENT IP BLOCK (only unlocked by Admin from dashboard)

interface AttemptRecord {
  failedCount: number;
  firstAttemptAt: number;
  lockedUntil: number; // Timestamp for 60s temporary lockout
}

const loginAttempts = new Map<string, AttemptRecord>();
const TEMP_LOCKOUT_ATTEMPTS = 5;
const PERMANENT_BLOCK_ATTEMPTS = 10;
const WINDOW_MS = 15 * 60 * 1000; // 15-minute rolling window
const TEMP_LOCKOUT_MS = 60 * 1000; // 60-second penalty lockout

// Check if an IP is in the permanent blacklist
export function isIpPermanentlyBlocked(ip: string): boolean {
  try {
    const db = getDb();
    return !!db.blockedIps?.some((item) => item.ip === ip);
  } catch {
    return false;
  }
}

// Admin unlock function
export function unblockIp(ipToUnlock: string): boolean {
  try {
    const db = getDb();
    if (!db.blockedIps) db.blockedIps = [];

    const initialLength = db.blockedIps.length;
    db.blockedIps = db.blockedIps.filter((b) => b.ip !== ipToUnlock);

    // Also clear in-memory rate limiting map for this IP
    loginAttempts.delete(ipToUnlock);

    if (db.blockedIps.length !== initialLength) {
      saveDb(db);
    }
    return true;
  } catch (error) {
    console.error('Error unblocking IP:', error);
    return false;
  }
}

// Admin manual block function
export function blockIp(ipToBlock: string, reason: string = 'Manually blocked by Admin'): boolean {
  try {
    const db = getDb();
    if (!db.blockedIps) db.blockedIps = [];

    if (!db.blockedIps.some((b) => b.ip === ipToBlock)) {
      db.blockedIps.push({
        ip: ipToBlock,
        reason,
        blockedAt: new Date().toISOString(),
        failedCount: PERMANENT_BLOCK_ATTEMPTS,
      });
      saveDb(db);
    }

    loginAttempts.delete(ipToBlock);
    return true;
  } catch (error) {
    console.error('Error blocking IP:', error);
    return false;
  }
}

// Retrieve all permanently blocked IPs from DB
export function getBlockedIps(): BlockedIpRecord[] {
  try {
    const db = getDb();
    return db.blockedIps || [];
  } catch {
    return [];
  }
}

export function checkRateLimit(ipOrId: string): {
  allowed: boolean;
  permanentlyBlocked: boolean;
  locked: boolean;
  remainingAttempts: number;
  retryAfterSeconds: number;
  message?: string;
} {
  // 1. First check if permanently blocked
  if (isIpPermanentlyBlocked(ipOrId)) {
    return {
      allowed: false,
      permanentlyBlocked: true,
      locked: true,
      remainingAttempts: 0,
      retryAfterSeconds: 0,
      message: 'Access Blocked: This IP address is permanently locked due to repeated incorrect PIN entries. Please contact Samar Administration from the dashboard to unlock.',
    };
  }

  const now = Date.now();
  const record = loginAttempts.get(ipOrId);

  if (!record) {
    return {
      allowed: true,
      permanentlyBlocked: false,
      locked: false,
      remainingAttempts: TEMP_LOCKOUT_ATTEMPTS,
      retryAfterSeconds: 0,
    };
  }

  // 2. Check if currently inside the 1-minute temporary lockout
  if (record.lockedUntil > now) {
    const retryAfterSeconds = Math.ceil((record.lockedUntil - now) / 1000);
    return {
      allowed: false,
      permanentlyBlocked: false,
      locked: true,
      remainingAttempts: 0,
      retryAfterSeconds,
      message: `Security Lockout Active: Too many failed attempts. Please wait ${retryAfterSeconds} seconds before retrying.`,
    };
  }

  // 3. If the temporary lockout has EXPIRED, unlock automatically!
  if (record.lockedUntil > 0 && record.lockedUntil <= now) {
    // Clear the lockout flag so user is allowed to proceed
    record.lockedUntil = 0;
  }

  // Check rolling window expiration
  if (now - record.firstAttemptAt > WINDOW_MS && record.failedCount < TEMP_LOCKOUT_ATTEMPTS) {
    loginAttempts.delete(ipOrId);
    return {
      allowed: true,
      permanentlyBlocked: false,
      locked: false,
      remainingAttempts: TEMP_LOCKOUT_ATTEMPTS,
      retryAfterSeconds: 0,
    };
  }

  // Calculate remaining attempts before next milestone
  // If failedCount < 5, remaining before 1-minute lockout is (5 - failedCount)
  // If failedCount >= 5, remaining before permanent block is (10 - failedCount)
  const remainingBeforePermanent = Math.max(0, PERMANENT_BLOCK_ATTEMPTS - record.failedCount);
  const remainingBeforeLockout = record.failedCount < TEMP_LOCKOUT_ATTEMPTS
    ? TEMP_LOCKOUT_ATTEMPTS - record.failedCount
    : remainingBeforePermanent;

  return {
    allowed: true, // Lockout has ended, so allowed is true!
    permanentlyBlocked: false,
    locked: false,
    remainingAttempts: remainingBeforeLockout,
    retryAfterSeconds: 0,
  };
}

export function recordFailedAttempt(ipOrId: string): {
  remainingAttempts: number;
  locked: boolean;
  permanentlyBlocked: boolean;
  retryAfterSeconds: number;
  message: string;
} {
  const now = Date.now();
  let record = loginAttempts.get(ipOrId);

  if (!record) {
    record = {
      failedCount: 1,
      firstAttemptAt: now,
      lockedUntil: 0,
    };
  } else {
    // If previous lockout expired, keep incrementing towards 10
    if (record.lockedUntil > 0 && record.lockedUntil <= now) {
      record.lockedUntil = 0;
    }
    record.failedCount += 1;
  }

  loginAttempts.set(ipOrId, record);

  // Check 1: Did we hit 10 failed attempts? -> PERMANENT BLOCK
  if (record.failedCount >= PERMANENT_BLOCK_ATTEMPTS) {
    // Add to persistent DB
    try {
      const db = getDb();
      if (!db.blockedIps) db.blockedIps = [];
      if (!db.blockedIps.some((b) => b.ip === ipOrId)) {
        db.blockedIps.push({
          ip: ipOrId,
          reason: '10 consecutive failed PIN attempts',
          blockedAt: new Date().toISOString(),
          failedCount: record.failedCount,
        });
        saveDb(db);
      }
    } catch (e) {
      console.error('Failed to persist blocked IP to DB:', e);
    }

    loginAttempts.delete(ipOrId);

    return {
      remainingAttempts: 0,
      locked: true,
      permanentlyBlocked: true,
      retryAfterSeconds: 0,
      message: 'Access Blocked: 10 incorrect PIN attempts reached. This device/IP has been permanently blocked. Only an Admin can unlock this IP from the dashboard.',
    };
  }

  // Check 2: Did we hit 5 failed attempts? -> 1-MINUTE TEMPORARY LOCKOUT
  if (record.failedCount === TEMP_LOCKOUT_ATTEMPTS) {
    record.lockedUntil = now + TEMP_LOCKOUT_MS;
    loginAttempts.set(ipOrId, record);

    return {
      remainingAttempts: 0,
      locked: true,
      permanentlyBlocked: false,
      retryAfterSeconds: Math.ceil(TEMP_LOCKOUT_MS / 1000),
      message: 'Too many failed attempts. Security lockout active for 60 seconds.',
    };
  }

  // Check 3: Attempts between 6 and 9 (after 1-minute lockout has expired)
  if (record.failedCount > TEMP_LOCKOUT_ATTEMPTS) {
    const remainingBeforePermanent = PERMANENT_BLOCK_ATTEMPTS - record.failedCount;
    return {
      remainingAttempts: remainingBeforePermanent,
      locked: false,
      permanentlyBlocked: false,
      retryAfterSeconds: 0,
      message: `Incorrect PIN code. WARNING: ${remainingBeforePermanent} attempt(s) remaining before this IP is PERMANENTLY BLOCKED.`,
    };
  }

  // Attempts 1 to 4
  const remainingBeforeLockout = TEMP_LOCKOUT_ATTEMPTS - record.failedCount;
  return {
    remainingAttempts: remainingBeforeLockout,
    locked: false,
    permanentlyBlocked: false,
    retryAfterSeconds: 0,
    message: `Incorrect PIN code. ${remainingBeforeLockout} attempt(s) remaining before 1-minute lockout.`,
  };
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
