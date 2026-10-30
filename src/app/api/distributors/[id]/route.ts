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
      return forbiddenResponse('Unauthorized: Admin privileges required to update distributor.');
    }

    const { id } = params;
    const body = await request.json();
    const db = getDb();

    if (!db.distributors) db.distributors = [];
    const index = db.distributors.findIndex((d) => d.id === id);
    if (index === -1) {
      return NextResponse.json({ success: false, message: 'Distributor not found' }, { status: 404 });
    }

    let updatedPin = db.distributors[index].pin;
    if (body.pin && body.pin !== db.distributors[index].pin) {
      const pinStr = String(body.pin).trim();
      if (!isValid6DigitPin(pinStr)) {
        return NextResponse.json({ success: false, message: 'PIN must be exactly 6 numeric digits' }, { status: 400 });
      }
      const pinConflict = db.distributors.find((d) => d.id !== id && d.pin === pinStr);
      if (pinConflict) {
        return NextResponse.json({ success: false, message: 'PIN already in use' }, { status: 400 });
      }
      updatedPin = pinStr;
    }

    db.distributors[index] = {
      ...db.distributors[index],
      name: body.name !== undefined ? sanitizeText(body.name) : db.distributors[index].name,
      contactPerson: body.contactPerson !== undefined ? sanitizeText(body.contactPerson) : db.distributors[index].contactPerson,
      phone: body.phone !== undefined ? sanitizeText(body.phone) : db.distributors[index].phone,
      pin: updatedPin,
      hq: body.hq !== undefined ? sanitizeText(body.hq) : db.distributors[index].hq,
      address: body.address !== undefined ? sanitizeText(body.address) : db.distributors[index].address,
      status: body.status || db.distributors[index].status,
    };

    saveDb(db);
    return NextResponse.json({ success: true, distributor: db.distributors[index] });
  } catch (error) {
    console.error('Error updating distributor', error);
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
      return forbiddenResponse('Unauthorized: Admin privileges required to delete distributor.');
    }

    const { id } = params;
    const db = getDb();

    if (!db.distributors) db.distributors = [];
    const index = db.distributors.findIndex((d) => d.id === id);
    if (index === -1) {
      return NextResponse.json({ success: false, message: 'Distributor not found' }, { status: 404 });
    }

    const removed = db.distributors.splice(index, 1);
    saveDb(db);
    return NextResponse.json({ success: true, removed: removed[0] });
  } catch (error) {
    console.error('Error deleting distributor', error);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}
