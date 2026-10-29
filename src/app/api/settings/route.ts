import { NextResponse } from 'next/server';
import { getDb, saveDb } from '@/lib/db';

export async function GET() {
  const db = getDb();
  // Don't leak full adminPin without verification or return settings with masked or explicit adminPin
  return NextResponse.json({ success: true, settings: db.settings });
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const db = getDb();

    db.settings = {
      ...db.settings,
      companyName: body.companyName || db.settings.companyName,
      tagline: body.tagline || db.settings.tagline,
      workingDaysPerMonth: Number(body.workingDaysPerMonth) || db.settings.workingDaysPerMonth,
      currency: body.currency || db.settings.currency,
      adminPin: body.adminPin ? String(body.adminPin).trim() : db.settings.adminPin,
    };

    saveDb(db);
    return NextResponse.json({ success: true, settings: db.settings });
  } catch (error) {
    console.error('Settings update error:', error);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}
