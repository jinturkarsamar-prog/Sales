import { NextResponse } from 'next/server';
import { getDb, saveDb } from '@/lib/db';
import { isValid6DigitPin, sanitizeText } from '@/lib/security';
import { getAuthSession, forbiddenResponse } from '@/lib/apiAuth';

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = getAuthSession(request);
    if (!session || session.role !== 'admin') {
      return forbiddenResponse('Unauthorized: Admin privileges required to update salesperson details.');
    }

    const { id } = params;
    const body = await request.json();
    const db = getDb();

    const index = db.salespeople.findIndex((s) => s.id === id);
    if (index === -1) {
      return NextResponse.json({ success: false, message: 'Salesperson not found' }, { status: 404 });
    }

    let updatedPin = db.salespeople[index].pin;
    if (body.pin && body.pin !== db.salespeople[index].pin) {
      const pinStr = String(body.pin).trim();
      if (!isValid6DigitPin(pinStr)) {
        return NextResponse.json({ success: false, message: 'PIN must be exactly 6 numeric digits' }, { status: 400 });
      }
      const pinConflict = db.salespeople.find((s) => s.id !== id && s.pin === pinStr);
      if (pinConflict) {
        return NextResponse.json({ success: false, message: 'PIN already in use' }, { status: 400 });
      }
      updatedPin = pinStr;
    }

    db.salespeople[index] = {
      ...db.salespeople[index],
      name: body.name !== undefined ? sanitizeText(body.name) : db.salespeople[index].name,
      phone: body.phone !== undefined ? sanitizeText(body.phone) : db.salespeople[index].phone,
      pin: updatedPin,
      hq: body.hq !== undefined ? sanitizeText(body.hq) : db.salespeople[index].hq,
      baseSalary: body.baseSalary !== undefined ? Math.max(0, Number(body.baseSalary)) : db.salespeople[index].baseSalary,
      dailyAllowance: body.dailyAllowance !== undefined ? Math.max(0, Number(body.dailyAllowance)) : db.salespeople[index].dailyAllowance,
      status: body.status || db.salespeople[index].status,
      assignedRouteIds: body.assignedRouteIds !== undefined ? body.assignedRouteIds : db.salespeople[index].assignedRouteIds,
    };

    saveDb(db);
    return NextResponse.json({ success: true, salesperson: db.salespeople[index] });
  } catch (error) {
    console.error('Update salesperson error:', error);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = getAuthSession(request);
    if (!session || session.role !== 'admin') {
      return forbiddenResponse('Unauthorized: Admin privileges required to delete salesperson.');
    }

    const { id } = params;
    const db = getDb();

    const index = db.salespeople.findIndex((s) => s.id === id);
    if (index === -1) {
      return NextResponse.json({ success: false, message: 'Salesperson not found' }, { status: 404 });
    }

    const removed = db.salespeople.splice(index, 1);
    saveDb(db);

    return NextResponse.json({ success: true, removed: removed[0] });
  } catch (error) {
    console.error('Delete salesperson error:', error);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}
