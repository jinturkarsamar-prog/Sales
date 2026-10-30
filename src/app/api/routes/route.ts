import { NextResponse } from 'next/server';
import { getDb, saveDb, RouteItem } from '@/lib/db';
import { getAuthSession, unauthorizedResponse, forbiddenResponse } from '@/lib/apiAuth';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const salespersonId = searchParams.get('salespersonId');
  const hq = searchParams.get('hq');

  const db = getDb();
  let routes = [...db.routes];

  if (salespersonId) {
    const salesman = db.salespeople.find((s) => s.id === salespersonId);
    if (salesman) {
      if (salesman.assignedRouteIds && salesman.assignedRouteIds.length > 0) {
        routes = routes.filter((r) => salesman.assignedRouteIds?.includes(r.id));
      } else {
        // Fallback to routes matching their HQ
        routes = routes.filter((r) => r.hq.toLowerCase() === salesman.hq.toLowerCase());
      }
    }
  } else if (hq) {
    routes = routes.filter((r) => r.hq.toLowerCase() === hq.toLowerCase());
  }

  return NextResponse.json({ success: true, routes });
}

export async function POST(request: Request) {
  try {
    const session = getAuthSession(request);
    if (!session) return unauthorizedResponse();
    if (session.role !== 'admin') return forbiddenResponse('Admin privileges required to create routes');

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
