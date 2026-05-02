import { NextRequest, NextResponse } from 'next/server';
import {
  createWebToken,
  fetchProtectedBackend,
  validateWebToken,
} from '@/lib/ecosystem-security';

type RouteContext = {
  params: {
    itemId: string;
  };
};

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const sessionId = validateWebToken(request, 'lazada');
    const response = await fetchProtectedBackend(
      `/lazada/go/${context.params.itemId}`,
      {
        redirect: 'manual',
      },
    );

    const location =
      response.headers.get('location') ||
      response.headers.get('Location') ||
      'https://lazada.vn';

    return NextResponse.json({
      success: true,
      data: {
        redirectUrl: location,
      },
      meta: {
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
