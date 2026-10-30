import { NextResponse } from 'next/server';
import { getDb, saveDb, Salesperson } from '@/lib/db';
import { isValid6DigitPin, sanitizeText } from '@/lib/security';
import { getAuthSession, unauthorizedResponse, forbiddenResponse } from '@/lib/apiAuth';

export async function GET(request: Request) {
  const session = getAuthSession(request);
  if (!session) {
    return unauthorizedResponse('Unauthorized: Authentication session required to view sales team.');
  }

  const db = getDb();

  // Admin gets full salesperson details including PINs for management
  if (session.role === 'admin') {
    return NextResponse.json({ success: true, salespeople: db.salespeople });
  }

  // Distributors only see salespeople in their own territory, and PINs are stripped
  if (session.role === 'distributor') {
    const territorySalesmen = db.salespeople
      .filter((s) => s.hq.toLowerCase() === (session.hq || '').toLowerCase())
      .map(({ pin: _pin, ...safeSp }) => safeSp);
    return NextResponse.json({ success: true, salespeople: territorySalesmen });
  }

  // Salespeople can view team without PINs
  const safeSalespeople = db.salespeople.map(({ pin: _pin, ...safeSp }) => safeSp);
  return NextResponse.json({ success: true, salespeople: safeSalespeople });
}

export async function POST(request: Request) {
  try {
    const session = getAuthSession(request);
    if (!session || session.role !== 'admin') {
      return forbiddenResponse('Unauthorized: Admin privileges required to add new salespeople.');
    }

    const body = await request.json();
    const { name, phone, pin, hq, baseSalary, dailyAllowance, assignedRouteIds } = body;

    if (!name || !pin || !hq) {
      return NextResponse.json(
        { success: false, message: 'Name, PIN, and HQ are required' },
        { status: 400 }
      );
    }

    const trimmedPin = String(pin).trim();
    if (!isValid6DigitPin(trimmedPin)) {
      return NextResponse.json(
        { success: false, message: 'PIN must be exactly 6 numeric digits' },
        { status: 400 }
      );
    }

    const db = getDb();

    // Ensure PIN is not duplicated
    const existing = db.salespeople.find((s) => s.pin === trimmedPin);
    if (existing) {
      return NextResponse.json(
        { success: false, message: 'This PIN is already assigned to another salesperson' },
        { status: 400 }
      );
    }

    const trimmedHq = sanitizeText(hq);

    // Default routes to HQ matching routes if not specified
    let routesToAssign = Array.isArray(assignedRouteIds) ? assignedRouteIds : [];
    if (routesToAssign.length === 0) {
      routesToAssign = db.routes
        .filter((r) => r.hq.toLowerCase() === trimmedHq.toLowerCase())
        .map((r) => r.id);
    }

    const newPerson: Salesperson = {
      id: `sp_${Date.now()}`,
      name: sanitizeText(name),
      phone: sanitizeText(phone),
      pin: trimmedPin,
      hq: trimmedHq,
      baseSalary: Math.max(0, Number(baseSalary) || 15000),
      dailyAllowance: Math.max(0, Number(dailyAllowance) || 300),
      status: 'active',
      joinedDate: new Date().toISOString().split('T')[0],
      assignedRouteIds: routesToAssign,
    };

    db.salespeople.push(newPerson);
    saveDb(db);

    return NextResponse.json({ success: true, salesperson: newPerson });
  } catch (error) {
    console.error('Create salesperson error:', error);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}
