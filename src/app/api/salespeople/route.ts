import { NextResponse } from 'next/server';
import { getDb, saveDb, Salesperson } from '@/lib/db';

export async function GET() {
  const db = getDb();
  return NextResponse.json({ success: true, salespeople: db.salespeople });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, phone, pin, hq, baseSalary, dailyAllowance, assignedRouteIds } = body;

    if (!name || !pin || !hq) {
      return NextResponse.json(
        { success: false, message: 'Name, PIN, and HQ are required' },
        { status: 400 }
      );
    }

    const db = getDb();

    // Ensure PIN is not duplicated
    const existing = db.salespeople.find((s) => s.pin === pin.trim());
    if (existing) {
      return NextResponse.json(
        { success: false, message: 'This PIN is already assigned to another salesperson' },
        { status: 400 }
      );
    }

    const trimmedHq = hq.trim();

    // Default routes to HQ matching routes if not specified
    let routesToAssign = Array.isArray(assignedRouteIds) ? assignedRouteIds : [];
    if (routesToAssign.length === 0) {
      routesToAssign = db.routes
        .filter((r) => r.hq.toLowerCase() === trimmedHq.toLowerCase())
        .map((r) => r.id);
    }

    const newPerson: Salesperson = {
      id: `sp_${Date.now()}`,
      name: name.trim(),
      phone: phone?.trim() || '',
      pin: pin.trim(),
      hq: trimmedHq,
      baseSalary: Number(baseSalary) || 15000,
      dailyAllowance: Number(dailyAllowance) || 300,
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
