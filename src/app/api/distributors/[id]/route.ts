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

    if (!db.distributors) db.distributors = [];
    const index = db.distributors.findIndex((d) => d.id === id);
    if (index === -1) {
      return NextResponse.json({ success: false, message: 'Distributor not found' }, { status: 404 });
    }

    if (body.pin && body.pin !== db.distributors[index].pin) {
      const pinConflict = db.distributors.find((d) => d.id !== id && d.pin === body.pin.trim());
      if (pinConflict) {
        return NextResponse.json({ success: false, message: 'PIN already in use' }, { status: 400 });
      }
    }

    db.distributors[index] = {
      ...db.distributors[index],
      name: body.name !== undefined ? body.name.trim() : db.distributors[index].name,
      contactPerson: body.contactPerson !== undefined ? body.contactPerson.trim() : db.distributors[index].contactPerson,
      phone: body.phone !== undefined ? body.phone.trim() : db.distributors[index].phone,
      pin: body.pin !== undefined ? body.pin.trim() : db.distributors[index].pin,
      hq: body.hq !== undefined ? body.hq.trim() : db.distributors[index].hq,
      address: body.address !== undefined ? body.address.trim() : db.distributors[index].address,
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
