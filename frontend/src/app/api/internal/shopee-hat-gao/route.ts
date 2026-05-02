import { NextRequest, NextResponse } from 'next/server';
import {
  createWebToken,
  fetchProtectedBackend,
  validateWebToken,
} from '@/lib/ecosystem-security';

export async function GET(request: NextRequest) {
  try {
    const sessionId = validateWebToken(request, 'shopee-hat-gao');
    const response = await fetchProtectedBackend('/flash-deals/shopee-hat-gao');
    const json = await response.json();

    return NextResponse.json({
      ...json,
      meta: {
        ...(json.meta || {}),
        nextToken: createWebToken(sessionId, 'shopee-hat-gao'),
      },
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: (error as Error).message },
      { status: 403 },
    );
  }
}
