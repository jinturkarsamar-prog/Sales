import { NextResponse } from 'next/server';
import { getDb, saveDb, Distributor } from '@/lib/db';
import { isValid6DigitPin, sanitizeText } from '@/lib/security';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const hq = searchParams.get('hq');

  const db = getDb();
  let distributors = [...(db.distributors || [])];

  if (hq) {
    distributors = distributors.filter((d) => d.hq.toLowerCase() === hq.toLowerCase());
  }

  return NextResponse.json({ success: true, distributors });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, contactPerson, phone, pin, hq, address } = body;

    if (!name || !pin || !hq) {
      return NextResponse.json(
        { success: false, message: 'Distributor name, PIN, and HQ are required' },
        { status: 400 }
      );
    }

    const trimmedPin = String(pin).trim();
    if (!isValid6DigitPin(trimmedPin)) {
      return NextResponse.json(
        { success: false, message: 'PIN must be exactly 6 numeric digits' },
        { status: 400 }
      );
    }

    const db = getDb();

    // Check duplicate PIN
    const existing = db.distributors?.find((d) => d.pin === trimmedPin);
    if (existing) {
      return NextResponse.json(
        { success: false, message: 'This PIN is already assigned to another distributor' },
        { status: 400 }
      );
    }

    const newDistributor: Distributor = {
      id: `dist_${Date.now()}`,
      name: sanitizeText(name),
      contactPerson: sanitizeText(contactPerson),
      phone: sanitizeText(phone),
      pin: trimmedPin,
      hq: sanitizeText(hq),
      address: sanitizeText(address),
      status: 'active',
    };

    if (!db.distributors) db.distributors = [];
    db.distributors.push(newDistributor);
    saveDb(db);

    return NextResponse.json({ success: true, distributor: newDistributor });
  } catch (error) {
    console.error('Error adding distributor', error);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}
