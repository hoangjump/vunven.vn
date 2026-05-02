import { NextRequest, NextResponse } from 'next/server';
import {
  createWebToken,
  fetchProtectedBackend,
  validateWebToken,
} from '@/lib/ecosystem-security';

export async function GET(request: NextRequest) {
  try {
    const sessionId = validateWebToken(request, 'deal1k');
    const search = request.nextUrl.search || '';
    const response = await fetchProtectedBackend(
      `/flash-deals/super-cheap${search}`,
    );
    const json = await response.json();

    return NextResponse.json({
      ...json,
      meta: {
        ...(json.meta || {}),
        nextToken: createWebToken(sessionId, 'deal1k'),
      },
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: (error as Error).message },
      { status: 403 },
    );
  }
}
