import { NextResponse } from 'next/server';
import { getDb, saveDb, DailyReport } from '@/lib/db';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const salespersonId = searchParams.get('salespersonId');
  const fromDate = searchParams.get('fromDate');
  const toDate = searchParams.get('toDate');
  const date = searchParams.get('date');

  const db = getDb();
  let reports = [...db.reports];

  if (salespersonId) {
    reports = reports.filter((r) => r.salespersonId === salespersonId);
  }

  if (date) {
    reports = reports.filter((r) => r.date === date);
  } else {
    if (fromDate) {
      reports = reports.filter((r) => r.date >= fromDate);
    }
    if (toDate) {
      reports = reports.filter((r) => r.date <= toDate);
    }
  }

  // Sort by date descending
  reports.sort((a, b) => b.date.localeCompare(a.date));

  return NextResponse.json({ success: true, reports });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      salespersonId,
      date,
      attendance,
      hq,
      routeId,
      routeName,
      town,
      totalCalls,
      productiveCalls,
      orderValue,
      travelAllowance,
      notes,
    } = body;

    if (!salespersonId || !date) {
      return NextResponse.json(
        { success: false, message: 'Salesperson ID and Date are required' },
        { status: 400 }
      );
    }

    const db = getDb();
    const salesperson = db.salespeople.find((s) => s.id === salespersonId);
    if (!salesperson) {
      return NextResponse.json({ success: false, message: 'Salesperson not found' }, { status: 404 });
    }

    // Determine DA
    let da = 0;
    if (attendance === 'present') {
      da = salesperson.dailyAllowance;
    } else if (attendance === 'half_day') {
      da = Math.round(salesperson.dailyAllowance / 2);
    } else {
      // leave
      da = 0;
    }

    // Determine TA
    let ta = Number(travelAllowance) || 0;
    if (routeId) {
      const matchedRoute = db.routes.find((r) => r.id === routeId);
      if (matchedRoute) {
        ta = matchedRoute.fixedTA;
      }
    }
    if (attendance === 'leave') {
      ta = 0;
    }

    const tCalls = attendance === 'leave' ? 0 : Number(totalCalls) || 0;
    const pCalls = attendance === 'leave' ? 0 : Math.min(Number(productiveCalls) || 0, tCalls);
    const oValue = attendance === 'leave' ? 0 : Number(orderValue) || 0;

    const existingIndex = db.reports.findIndex(
      (r) => r.salespersonId === salespersonId && r.date === date
    );

    const now = new Date().toISOString();

    let savedReport: DailyReport;

    if (existingIndex >= 0) {
      savedReport = {
        ...db.reports[existingIndex],
        attendance: attendance || 'present',
        hq: hq || salesperson.hq,
        routeId: routeId || undefined,
        routeName: attendance === 'leave' ? 'Leave' : (routeName || 'Custom Route'),
        town: attendance === 'leave' ? '—' : (town || '—'),
        totalCalls: tCalls,
        productiveCalls: pCalls,
        orderValue: oValue,
        travelAllowance: ta,
        dailyAllowance: da,
        notes: notes || '',
        updatedAt: now,
      };
      db.reports[existingIndex] = savedReport;
    } else {
      savedReport = {
        id: `rep_${Date.now()}`,
        salespersonId: salesperson.id,
        salespersonName: salesperson.name,
        date,
        attendance: attendance || 'present',
        hq: hq || salesperson.hq,
        routeId: routeId || undefined,
        routeName: attendance === 'leave' ? 'Leave' : (routeName || 'Custom Route'),
        town: attendance === 'leave' ? '—' : (town || '—'),
        totalCalls: tCalls,
        productiveCalls: pCalls,
        orderValue: oValue,
        travelAllowance: ta,
        dailyAllowance: da,
        notes: notes || '',
        submittedAt: now,
        updatedAt: now,
      };
      db.reports.push(savedReport);
    }

    saveDb(db);
    return NextResponse.json({ success: true, report: savedReport });
  } catch (error) {
    console.error('Save report error:', error);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}
