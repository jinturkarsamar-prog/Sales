import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getAuthSession, unauthorizedResponse, forbiddenResponse } from '@/lib/apiAuth';

export async function GET(request: Request) {
  // 1. Strict Authentication Check
  const session = getAuthSession(request);
  if (!session) {
    return unauthorizedResponse('Unauthorized access: Authentication required to view salary calculations.');
  }

  // 2. Role-Based Access Control
  if (session.role === 'distributor') {
    return forbiddenResponse('Distributors are not authorized to view employee salary information.');
  }

  const { searchParams } = new URL(request.url);
  const requestedSpId = searchParams.get('salespersonId');
  const fromDate = searchParams.get('fromDate') || '2026-10-01';
  const toDate = searchParams.get('toDate') || '2026-10-31';

  const db = getDb();
  const workingDaysPerMonth = db.settings.workingDaysPerMonth || 26;

  let salespeople = [...db.salespeople];

  // If logged in as Salesperson, they can strictly ONLY view their own salary
  if (session.role === 'salesperson') {
    salespeople = salespeople.filter((s) => s.id === session.id);
  } else if (requestedSpId) {
    // Admin filtering by specific salesperson
    salespeople = salespeople.filter((s) => s.id === requestedSpId);
  }

  // Find all auto-mapped and company holidays in the period
  const holidaysInPeriod = db.holidays.filter(
    (h) => h.date >= fromDate && h.date <= toDate
  );

  const results = salespeople.map((sp) => {
    // Find all reports in date range
    const personReports = db.reports.filter(
      (r) => r.salespersonId === sp.id && r.date >= fromDate && r.date <= toDate
    );

    let presentDays = 0;
    let leaveDays = 0;
    let holidayDays = 0;
    let totalCalls = 0;
    let productiveCalls = 0;
    let totalOrderValue = 0;
    let totalTA = 0;
    let totalDA = 0;

    personReports.forEach((r) => {
      if (r.attendance === 'present') {
        presentDays += 1;
      } else if (r.attendance === 'leave') {
        leaveDays += 1;
      } else if (r.attendance === 'holiday') {
        holidayDays += 1;
      }

      totalCalls += r.totalCalls || 0;
      productiveCalls += r.productiveCalls || 0;
      totalOrderValue += r.orderValue || 0;
      totalTA += r.travelAllowance || 0;
      totalDA += r.dailyAllowance || 0;
    });

    // Effective leave is only unpaid leave (holidays have ZERO deduction)
    const perDaySalary = sp.baseSalary / workingDaysPerMonth;
    const leaveDeduction = Math.round(perDaySalary * leaveDays);
    const netBaseSalary = Math.max(0, sp.baseSalary - leaveDeduction);
    const netPayable = Math.round(netBaseSalary + totalTA + totalDA);

    const productivityRate =
      totalCalls > 0 ? Math.round((productiveCalls / totalCalls) * 100) : 0;

    const avgDailyOrderValue =
      presentDays > 0 ? Math.round(totalOrderValue / presentDays) : 0;

    const costToValueRatio =
      netPayable > 0 ? Number((totalOrderValue / netPayable).toFixed(1)) : 0;

    // SECURITY: Strictly strip the PIN code from the returned salesperson object
    const safeSalesperson = {
      id: sp.id,
      name: sp.name,
      phone: sp.phone,
      hq: sp.hq,
      baseSalary: sp.baseSalary,
      dailyAllowance: sp.dailyAllowance,
      status: sp.status,
      joinedDate: sp.joinedDate,
      assignedRouteIds: sp.assignedRouteIds || [],
    };

    return {
      salesperson: safeSalesperson,
      period: { fromDate, toDate },
      attendance: {
        totalLoggedDays: personReports.length,
        presentDays,
        leaveDays,
        holidayDays,
        holidaysInPeriodCount: holidaysInPeriod.length,
        workingDaysCount: presentDays,
      },
      metrics: {
        totalCalls,
        productiveCalls,
        productivityRate,
        totalOrderValue,
        avgDailyOrderValue,
        costToValueRatio,
      },
      salary: {
        baseSalary: sp.baseSalary,
        workingDaysPerMonth,
        leaveDeduction,
        netBaseSalary,
        totalTA,
        totalDA,
        netPayable,
      },
      dailyBreakdown: personReports,
    };
  });

  return NextResponse.json({
    success: true,
    currency: db.settings.currency,
    period: { fromDate, toDate },
    holidaysInPeriod,
    results,
  });
}
