import { NextResponse } from 'next/server';
import { getDb, saveDb, HolidayItem } from '@/lib/db';
import { getAuthSession, unauthorizedResponse, forbiddenResponse } from '@/lib/apiAuth';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const year = searchParams.get('year');

  const db = getDb();
  let holidays = [...db.holidays];

  if (year) {
    holidays = holidays.filter((h) => h.date.startsWith(year));
  }

  // Sort chronologically
  holidays.sort((a, b) => a.date.localeCompare(b.date));

  return NextResponse.json({ success: true, holidays });
}

export async function POST(request: Request) {
  try {
    const session = getAuthSession(request);
    if (!session) return unauthorizedResponse();
    if (session.role !== 'admin') return forbiddenResponse('Admin privileges required to manage holidays');

    const body = await request.json();
    const { date, name, type } = body;

    if (!date || !name) {
      return NextResponse.json(
        { success: false, message: 'Date and holiday name are required' },
        { status: 400 }
      );
    }

    const db = getDb();

    // Check if duplicate date already exists
    const existingIndex = db.holidays.findIndex((h) => h.date === date.trim());
    if (existingIndex >= 0) {
      db.holidays[existingIndex].name = name.trim();
      db.holidays[existingIndex].type = type || 'company';
      saveDb(db);
      return NextResponse.json({ success: true, holiday: db.holidays[existingIndex] });
    }

    const newHoliday: HolidayItem = {
      id: `hol_${Date.now()}`,
      date: date.trim(),
      name: name.trim(),
      type: type || 'company',
      isAutoMapped: false,
    };

    db.holidays.push(newHoliday);
    db.holidays.sort((a, b) => a.date.localeCompare(b.date));
    saveDb(db);

    return NextResponse.json({ success: true, holiday: newHoliday });
  } catch (error) {
    console.error('Error adding holiday', error);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}
