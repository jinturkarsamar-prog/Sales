import { NextResponse } from 'next/server';
import { getDb, saveDb } from '@/lib/db';

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const body = await request.json();
    const db = getDb();

    const index = db.salespeople.findIndex((s) => s.id === id);
    if (index === -1) {
      return NextResponse.json({ success: false, message: 'Salesperson not found' }, { status: 404 });
    }

    if (body.pin && body.pin !== db.salespeople[index].pin) {
      const pinConflict = db.salespeople.find((s) => s.id !== id && s.pin === body.pin.trim());
      if (pinConflict) {
        return NextResponse.json({ success: false, message: 'PIN already in use' }, { status: 400 });
      }
    }

    db.salespeople[index] = {
      ...db.salespeople[index],
      name: body.name !== undefined ? body.name.trim() : db.salespeople[index].name,
      phone: body.phone !== undefined ? body.phone.trim() : db.salespeople[index].phone,
      pin: body.pin !== undefined ? body.pin.trim() : db.salespeople[index].pin,
      hq: body.hq !== undefined ? body.hq.trim() : db.salespeople[index].hq,
      baseSalary: body.baseSalary !== undefined ? Number(body.baseSalary) : db.salespeople[index].baseSalary,
      dailyAllowance: body.dailyAllowance !== undefined ? Number(body.dailyAllowance) : db.salespeople[index].dailyAllowance,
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
