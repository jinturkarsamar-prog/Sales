import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import {
  extractClientIp,
  checkRateLimit,
  recordFailedAttempt,
  clearRateLimit,
  safeComparePins,
  isValid6DigitPin,
  createSessionToken,
} from '@/lib/security';

export async function POST(request: Request) {
  try {
    const clientIp = extractClientIp(request);

    // 1. Anti-Brute-Force Rate Limiting
    const rateStatus = checkRateLimit(clientIp);
    if (!rateStatus.allowed) {
      return NextResponse.json(
        {
          success: false,
          locked: true,
          retryAfterSeconds: rateStatus.retryAfterSeconds,
          message: `Too many failed attempts. Security lockout active for ${rateStatus.retryAfterSeconds} seconds.`,
        },
        { status: 429, headers: { 'Retry-After': String(rateStatus.retryAfterSeconds) } }
      );
    }

    const { pin } = await request.json();
    if (!pin || typeof pin !== 'string') {
      return NextResponse.json({ success: false, message: 'PIN code is required' }, { status: 400 });
    }

    const trimmedPin = pin.trim();

    // 2. Strict PIN Format Validation (must be 6 numeric digits)
    if (!isValid6DigitPin(trimmedPin)) {
      const fail = recordFailedAttempt(clientIp);
      return NextResponse.json(
        {
          success: false,
          remainingAttempts: fail.remainingAttempts,
          retryAfterSeconds: fail.retryAfterSeconds,
          message: 'PIN must be exactly 6 numeric digits.',
        },
        { status: 400 }
      );
    }

    const db = getDb();

    // 3. Constant-Time Admin PIN Verification
    if (safeComparePins(trimmedPin, db.settings.adminPin)) {
      clearRateLimit(clientIp);
      const user = {
        id: 'admin',
        name: 'Management Admin',
        role: 'admin' as const,
        companyName: db.settings.companyName,
      };
      const token = createSessionToken({ id: user.id, role: 'admin', name: user.name });

      return NextResponse.json({
        success: true,
        role: 'admin',
        user,
        token,
      });
    }

    // 4. Constant-Time Distributor PINs Verification
    const matchedDistributor = db.distributors?.find(
      (d) => d.status === 'active' && safeComparePins(trimmedPin, d.pin)
    );

    if (matchedDistributor) {
      clearRateLimit(clientIp);
      const user = {
        id: matchedDistributor.id,
        name: matchedDistributor.name,
        contactPerson: matchedDistributor.contactPerson,
        phone: matchedDistributor.phone,
        hq: matchedDistributor.hq,
        address: matchedDistributor.address,
        role: 'distributor' as const,
      };
      const token = createSessionToken({
        id: user.id,
        role: 'distributor',
        hq: user.hq,
        name: user.name,
      });

      return NextResponse.json({
        success: true,
        role: 'distributor',
        user,
        token,
      });
    }

    // 5. Constant-Time Salespeople PINs Verification
    const salesman = db.salespeople.find(
      (sp) => sp.status === 'active' && safeComparePins(trimmedPin, sp.pin)
    );

    if (salesman) {
      clearRateLimit(clientIp);
      const user = {
        id: salesman.id,
        name: salesman.name,
        phone: salesman.phone,
        hq: salesman.hq,
        baseSalary: salesman.baseSalary,
        dailyAllowance: salesman.dailyAllowance,
        assignedRouteIds: salesman.assignedRouteIds || [],
        role: 'salesperson' as const,
      };
      const token = createSessionToken({
        id: user.id,
        role: 'salesperson',
        hq: user.hq,
        name: user.name,
      });

      return NextResponse.json({
        success: true,
        role: 'salesperson',
        user,
        token,
      });
    }

    // 6. Record Failed Attempt
    const failStatus = recordFailedAttempt(clientIp);

    if (failStatus.locked) {
      return NextResponse.json(
        {
          success: false,
          locked: true,
          remainingAttempts: 0,
          retryAfterSeconds: failStatus.retryAfterSeconds,
          message: `Too many failed attempts. Account temporarily locked for ${failStatus.retryAfterSeconds} seconds.`,
        },
        { status: 429, headers: { 'Retry-After': String(failStatus.retryAfterSeconds) } }
      );
    }

    return NextResponse.json(
      {
        success: false,
        remainingAttempts: failStatus.remainingAttempts,
        message: `Incorrect PIN code. ${failStatus.remainingAttempts} attempt(s) remaining before temporary lockout.`,
      },
      { status: 401 }
    );
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}
