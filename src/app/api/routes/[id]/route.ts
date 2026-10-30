import { NextResponse } from 'next/server';
import { getDb, saveDb } from '@/lib/db';
import { getAuthSession, unauthorizedResponse, forbiddenResponse } from '@/lib/apiAuth';

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = getAuthSession(request);
    if (!session) return unauthorizedResponse();
    if (session.role !== 'admin') return forbiddenResponse('Admin privileges required to edit routes');

    const { id } = params;
    const body = await request.json();
    const db = getDb();

    const index = db.routes.findIndex((r) => r.id === id);
    if (index === -1) {
      return NextResponse.json({ success: false, message: 'Route not found' }, { status: 404 });
    }

    db.routes[index] = {
      ...db.routes[index],
      name: body.name !== undefined ? body.name.trim() : db.routes[index].name,
      hq: body.hq !== undefined ? body.hq.trim() : db.routes[index].hq,
      town: body.town !== undefined ? body.town.trim() : db.routes[index].town,
      fixedTA: body.fixedTA !== undefined ? Number(body.fixedTA) : db.routes[index].fixedTA,
    };

    saveDb(db);
    return NextResponse.json({ success: true, route: db.routes[index] });
  } catch (error) {
    console.error('Update route error:', error);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = getAuthSession(request);
    if (!session) return unauthorizedResponse();
    if (session.role !== 'admin') return forbiddenResponse('Admin privileges required to delete routes');

    const { id } = params;
    const db = getDb();

    const index = db.routes.findIndex((r) => r.id === id);
    if (index === -1) {
      return NextResponse.json({ success: false, message: 'Route not found' }, { status: 404 });
    }

    const removed = db.routes.splice(index, 1);
    saveDb(db);
    return NextResponse.json({ success: true, removed: removed[0] });
  } catch (error) {
    console.error('Delete route error:', error);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}
