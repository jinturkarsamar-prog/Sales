import { NextResponse } from 'next/server';
import { verifySessionToken, SessionPayload } from '@/lib/security';

export function getAuthSession(request: Request): SessionPayload | null {
  const authHeader = request.headers.get('authorization');
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    return verifySessionToken(token);
  }

  // Also check query param ?token= (for direct download links if ever needed)
  try {
    const url = new URL(request.url);
    const queryToken = url.searchParams.get('token');
    if (queryToken) {
      return verifySessionToken(queryToken);
    }
  } catch {}

  return null;
}

export function unauthorizedResponse(message: string = 'Unauthorized access: Valid session token required.') {
  return NextResponse.json(
    {
      success: false,
      message,
    },
    { status: 401 }
  );
}

export function forbiddenResponse(message: string = 'Forbidden: You do not have permission to access this resource.') {
  return NextResponse.json(
    {
      success: false,
      message,
    },
    { status: 403 }
  );
}
