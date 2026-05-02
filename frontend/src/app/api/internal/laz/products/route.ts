import { NextRequest, NextResponse } from 'next/server';
import {
  createWebToken,
  fetchProtectedBackend,
  validateWebToken,
} from '@/lib/ecosystem-security';

export async function GET(request: NextRequest) {
  try {
    const sessionId = validateWebToken(request, 'lazada');
    const search = request.nextUrl.search || '';
    const response = await fetchProtectedBackend(`/lazada/products${search}`);
    const json = await response.json();

    return NextResponse.json({
      ...json,
      meta: {
        ...(json.meta || {}),
        nextToken: createWebToken(sessionId, 'lazada'),
      },
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: (error as Error).message },
      { status: 403 },
    );
  }
}
