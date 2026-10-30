import { NextResponse } from 'next/server';
import { getDb, saveDb } from '@/lib/db';
import { verifySessionToken, isValid6DigitPin, sanitizeText } from '@/lib/security';

export async function GET(request: Request) {
  const authHeader = request.headers.get('authorization');
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
  const session = verifySessionToken(token);

  const db = getDb();

  // If valid admin session, return full settings. Otherwise mask adminPin!
  if (session && session.role === 'admin') {
    return NextResponse.json({ success: true, settings: db.settings });
  }

  // Mask sensitive credentials for unauthenticated or non-admin callers
  const safeSettings = {
    ...db.settings,
    adminPin: '******',
  };

  return NextResponse.json({ success: true, settings: safeSettings });
}

export async function PUT(request: Request) {
  try {
    const authHeader = request.headers.get('authorization');
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
    const session = verifySessionToken(token);

    if (!session || session.role !== 'admin') {
      return NextResponse.json(
        { success: false, message: 'Unauthorized: Admin privileges required to update configuration' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const db = getDb();

    let newAdminPin = db.settings.adminPin;
    if (body.adminPin && body.adminPin !== '******') {
      const pinStr = String(body.adminPin).trim();
      if (!isValid6DigitPin(pinStr)) {
        return NextResponse.json(
          { success: false, message: 'Admin PIN must be exactly 6 numeric digits' },
          { status: 400 }
        );
      }
      newAdminPin = pinStr;
    }

    db.settings = {
      ...db.settings,
      companyName: sanitizeText(body.companyName) || db.settings.companyName,
      tagline: sanitizeText(body.tagline) || db.settings.tagline,
      workingDaysPerMonth: Math.min(31, Math.max(1, Number(body.workingDaysPerMonth) || 26)),
      currency: '₹',
      adminPin: newAdminPin,
    };

    saveDb(db);
    return NextResponse.json({ success: true, settings: db.settings });
  } catch (error) {
    console.error('Settings update error:', error);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}
