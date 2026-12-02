import { NextResponse } from 'next/server';
import { getDb, saveDb, DailyReport } from '@/lib/db';
import { sanitizeText } from '@/lib/security';
import { getAuthSession, unauthorizedResponse, forbiddenResponse } from '@/lib/apiAuth';

export async function GET(request: Request) {
  const session = getAuthSession(request);
  if (!session) {
    return unauthorizedResponse('Unauthorized: Authentication required to view field activity.');
  }

  const { searchParams } = new URL(request.url);
  const salespersonId = searchParams.get('salespersonId');
  const fromDate = searchParams.get('fromDate');
  const toDate = searchParams.get('toDate');
  const date = searchParams.get('date');

  const db = getDb();
  let reports = [...db.reports];

  // Role-based territory / user isolation
  if (session.role === 'salesperson') {
    reports = reports.filter((r) => r.salespersonId === session.id);
  } else if (session.role === 'distributor') {
    reports = reports.filter((r) => r.hq.toLowerCase() === (session.hq || '').toLowerCase());
  } else if (salespersonId) {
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
    const session = getAuthSession(request);
    if (!session) {
      return unauthorizedResponse('Unauthorized: Authentication required to submit field reports.');
    }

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

    // Salespeople can only submit reports under their own ID
    if (session.role === 'salesperson' && session.id !== salespersonId) {
      return forbiddenResponse('You are not authorized to submit reports for another salesperson.');
    }

    if (session.role === 'distributor') {
      return forbiddenResponse('Distributors cannot submit or modify field reports.');
    }

    const db = getDb();
    const salesperson = db.salespeople.find((s) => s.id === salespersonId);
    if (!salesperson) {
      return NextResponse.json({ success: false, message: 'Salesperson not found' }, { status: 404 });
    }

    const isWorking = attendance === 'present';
    const isHoliday = attendance === 'holiday';

    // Determine DA (0 on leave and holiday, full on working; admin may override)
    let da = isWorking ? salesperson.dailyAllowance : 0;
    if (session.role === 'admin' && body.dailyAllowance !== undefined && body.dailyAllowance !== null) {
      da = isWorking ? Math.max(0, Number(body.dailyAllowance) || 0) : 0;
    }

    // Determine TA (admin may override; otherwise route fixedTA applies)
    let ta = 0;
    if (isWorking) {
      if (session.role === 'admin' && travelAllowance !== undefined && travelAllowance !== null) {
        ta = Math.max(0, Number(travelAllowance) || 0);
      } else {
        ta = Number(travelAllowance) || 0;
        if (routeId) {
          const matchedRoute = db.routes.find((r) => r.id === routeId);
          if (matchedRoute) {
            ta = matchedRoute.fixedTA;
          }
        }
      }
    }

    const tCalls = isWorking ? Number(totalCalls) || 0 : 0;
    const pCalls = isWorking ? Math.min(Number(productiveCalls) || 0, tCalls) : 0;
    const oValue = isWorking ? Number(orderValue) || 0 : 0;

    const existingIndex = db.reports.findIndex(
      (r) => r.salespersonId === salespersonId && r.date === date
    );

    const now = new Date().toISOString();

    let displayRoute = 'Standard Route';
    if (isHoliday) {
      displayRoute = 'Holiday';
    } else if (!isWorking) {
      displayRoute = 'Leave';
    } else {
      displayRoute = sanitizeText(routeName) || 'Assigned Route';
    }

    const cleanTown = isWorking ? (sanitizeText(town) || '—') : '—';
    const cleanNotes = sanitizeText(notes);

    let savedReport: DailyReport;

    if (existingIndex >= 0) {
      savedReport = {
        ...db.reports[existingIndex],
        attendance: attendance || 'present',
        hq: hq || salesperson.hq,
        routeId: isWorking && routeId ? routeId : undefined,
        routeName: displayRoute,
        town: cleanTown,
        totalCalls: tCalls,
        productiveCalls: pCalls,
        orderValue: oValue,
        travelAllowance: ta,
        dailyAllowance: da,
        notes: cleanNotes,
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
        routeId: isWorking && routeId ? routeId : undefined,
        routeName: displayRoute,
        town: cleanTown,
        totalCalls: tCalls,
        productiveCalls: pCalls,
        orderValue: oValue,
        travelAllowance: ta,
        dailyAllowance: da,
        notes: cleanNotes,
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
