import { NextResponse } from 'next/server';
import { getDb, saveDb } from '@/lib/db';
import { getAuthSession, unauthorizedResponse, forbiddenResponse } from '@/lib/apiAuth';

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = getAuthSession(request);
    if (!session) return unauthorizedResponse();
    if (session.role !== 'admin') return forbiddenResponse('Admin privileges required');

    const { id } = params;
    const db = getDb();

    const index = db.holidays.findIndex((h) => h.id === id);
    if (index === -1) {
      return NextResponse.json({ success: false, message: 'Holiday not found' }, { status: 404 });
    }

    const removed = db.holidays.splice(index, 1);
    saveDb(db);
    return NextResponse.json({ success: true, removed: removed[0] });
  } catch (error) {
    console.error('Error deleting holiday', error);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}
