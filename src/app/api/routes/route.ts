import { NextResponse } from 'next/server';
import { getDb, saveDb, RouteItem } from '@/lib/db';

export async function GET() {
  const db = getDb();
  return NextResponse.json({ success: true, routes: db.routes });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, hq, town, fixedTA } = body;

    if (!name) {
      return NextResponse.json({ success: false, message: 'Route name is required' }, { status: 400 });
    }

    const db = getDb();
    const newRoute: RouteItem = {
      id: `rt_${Date.now()}`,
      name: name.trim(),
      hq: hq?.trim() || '',
      town: town?.trim() || '',
      fixedTA: Number(fixedTA) || 0,
    };

    db.routes.push(newRoute);
    saveDb(db);

    return NextResponse.json({ success: true, route: newRoute });
  } catch (error) {
    console.error('Create route error:', error);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}
