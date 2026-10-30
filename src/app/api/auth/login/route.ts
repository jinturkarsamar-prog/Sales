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

export async function GET(request: Request) {
  const clientIp = extractClientIp(request);
  const status = checkRateLimit(clientIp);
  return NextResponse.json({
    success: true,
    clientIp,
    ...status,
  });
}

export async function POST(request: Request) {
  try {
    const clientIp = extractClientIp(request);

    // 1. Anti-Brute-Force & Permanent Block Verification
    const rateStatus = checkRateLimit(clientIp);
    if (!rateStatus.allowed) {
      if (rateStatus.permanentlyBlocked) {
        return NextResponse.json(
          {
            success: false,
            permanentlyBlocked: true,
            locked: true,
            clientIp,
            message: rateStatus.message || 'Access Blocked: This IP is permanently locked due to 10 incorrect PIN attempts. Contact Samar Admin to unlock.',
          },
          { status: 403 }
        );
      }

      if (rateStatus.locked) {
        return NextResponse.json(
          {
            success: false,
            locked: true,
            permanentlyBlocked: false,
            retryAfterSeconds: rateStatus.retryAfterSeconds,
            clientIp,
            message: rateStatus.message || `Security lockout active for ${rateStatus.retryAfterSeconds} seconds.`,
          },
          { status: 429, headers: { 'Retry-After': String(rateStatus.retryAfterSeconds) } }
        );
      }
    }

    const { pin } = await request.json();
    if (!pin || typeof pin !== 'string') {
      return NextResponse.json({ success: false, message: 'PIN code is required' }, { status: 400 });
    }

    const trimmedPin = pin.trim();

    // 2. Strict PIN Format Validation (must be 6 numeric digits)
    if (!isValid6DigitPin(trimmedPin)) {
      const fail = recordFailedAttempt(clientIp);
      if (fail.permanentlyBlocked) {
        return NextResponse.json(
          { success: false, permanentlyBlocked: true, locked: true, clientIp, message: fail.message },
          { status: 403 }
        );
      }
      return NextResponse.json(
        {
          success: false,
          remainingAttempts: fail.remainingAttempts,
          retryAfterSeconds: fail.retryAfterSeconds,
          clientIp,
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

    // If 10 failed attempts reached -> Permanently Blocked
    if (failStatus.permanentlyBlocked) {
      return NextResponse.json(
        {
          success: false,
          locked: true,
          permanentlyBlocked: true,
          clientIp,
          message: failStatus.message,
        },
        { status: 403 }
      );
    }

    // If 5 failed attempts reached -> 60s Temporary Lockout
    if (failStatus.locked) {
      return NextResponse.json(
        {
          success: false,
          locked: true,
          permanentlyBlocked: false,
          remainingAttempts: 0,
          retryAfterSeconds: failStatus.retryAfterSeconds,
          clientIp,
          message: failStatus.message,
        },
        { status: 429, headers: { 'Retry-After': String(failStatus.retryAfterSeconds) } }
      );
    }

    // Otherwise, return remaining attempts warning
    return NextResponse.json(
      {
        success: false,
        remainingAttempts: failStatus.remainingAttempts,
        clientIp,
        message: failStatus.message,
      },
      { status: 401 }
    );
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}
