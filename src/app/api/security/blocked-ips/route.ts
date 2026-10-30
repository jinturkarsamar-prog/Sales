import { NextResponse } from 'next/server';
import { getBlockedIps, unblockIp, blockIp, verifySessionToken } from '@/lib/security';

export async function GET(request: Request) {
  try {
    const authHeader = request.headers.get('authorization');
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
    const session = verifySessionToken(token);

    if (!session || session.role !== 'admin') {
      return NextResponse.json(
        { success: false, message: 'Unauthorized: Admin privileges required' },
        { status: 403 }
      );
    }

    const blocked = getBlockedIps();
    return NextResponse.json({ success: true, blockedIps: blocked });
  } catch (error) {
    console.error('Error fetching blocked IPs:', error);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get('authorization');
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
    const session = verifySessionToken(token);

    if (!session || session.role !== 'admin') {
      return NextResponse.json(
        { success: false, message: 'Unauthorized: Admin privileges required' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { action, ip, reason } = body;

    if (!ip || typeof ip !== 'string') {
      return NextResponse.json(
        { success: false, message: 'Valid IP address is required' },
        { status: 400 }
      );
    }

    const trimmedIp = ip.trim();

    if (action === 'unlock' || action === 'unblock') {
      const success = unblockIp(trimmedIp);
      return NextResponse.json({
        success,
        message: `IP ${trimmedIp} has been successfully unlocked. Device can now attempt login.`,
      });
    }

    if (action === 'block') {
      const success = blockIp(trimmedIp, reason || 'Manually blocked by Admin');
      return NextResponse.json({
        success,
        message: `IP ${trimmedIp} has been blocked from accessing the system.`,
      });
    }

    return NextResponse.json(
      { success: false, message: 'Invalid action. Expected "unlock" or "block".' },
      { status: 400 }
    );
  } catch (error) {
    console.error('Error managing blocked IP:', error);
    return NextResponse.json({ success: false, message: 'Server error' }, { status: 500 });
  }
}
