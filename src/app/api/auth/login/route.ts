import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function POST(request: Request) {
  try {
    const { pin } = await request.json();
    if (!pin || typeof pin !== 'string') {
      return NextResponse.json({ success: false, message: 'PIN is required' }, { status: 400 });
    }

    const trimmedPin = pin.trim();
    const db = getDb();

    // 1. Check if Admin PIN
    if (trimmedPin === db.settings.adminPin) {
      return NextResponse.json({
        success: true,
        role: 'admin',
        user: {
          id: 'admin',
          name: 'Management Admin',
          role: 'admin',
          companyName: db.settings.companyName,
        },
      });
    }

    // 2. Check Distributor PINs
    const matchedDistributor = db.distributors?.find(
      (d) => d.pin === trimmedPin && d.status === 'active'
    );

    if (matchedDistributor) {
      return NextResponse.json({
        success: true,
        role: 'distributor',
        user: {
          id: matchedDistributor.id,
          name: matchedDistributor.name,
          contactPerson: matchedDistributor.contactPerson,
          phone: matchedDistributor.phone,
          hq: matchedDistributor.hq,
          address: matchedDistributor.address,
          role: 'distributor',
        },
      });
    }

    // 3. Check Salespeople PINs
    const salesman = db.salespeople.find(
      (sp) => sp.pin === trimmedPin && sp.status === 'active'
    );

    if (salesman) {
      return NextResponse.json({
        success: true,
        role: 'salesperson',
        user: {
          id: salesman.id,
          name: salesman.name,
          phone: salesman.phone,
          hq: salesman.hq,
          baseSalary: salesman.baseSalary,
          dailyAllowance: salesman.dailyAllowance,
          assignedRouteIds: salesman.assignedRouteIds || [],
          role: 'salesperson',
        },
      });
    }

    return NextResponse.json(
      { success: false, message: 'Invalid PIN. Please check and try again.' },
      { status: 401 }
    );
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}
