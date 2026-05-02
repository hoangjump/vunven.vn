import { NextRequest, NextResponse } from 'next/server';
import { getApiBaseUrl } from '@/lib/utils';

/**
 * GET /wrapped/[code]
 * Trả về HTML trực tiếp - bypass Next.js layout hoàn toàn
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { code: string } }
) {
  const { code } = params;
  const apiUrl = getApiBaseUrl();
  
  try {
    // Fetch HTML từ API
    const response = await fetch(`${apiUrl}/wrapped/view/${code}`, {
      cache: 'no-store',
    });
    
    if (!response.ok) {
      // Return error page
      const errorHtml = `
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Wrapped không tìm thấy - VunVen</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: system-ui, -apple-system, sans-serif;
      background: #0a1628;
      color: white;
      min-height: 100vh;
      display: flex;
      justify-content: center;
      align-items: center;
    }
    .container { text-align: center; padding: 20px; }
    h1 { font-size: 2rem; margin-bottom: 1rem; }
    p { opacity: 0.7; margin-bottom: 2rem; }
    a { color: #E8FF00; text-decoration: none; }
    a:hover { text-decoration: underline; }
  </style>
</head>
<body>
  <div class="container">
    <h1>😢 Wrapped không tìm thấy</h1>
    <p>Link có thể đã hết hạn hoặc không tồn tại</p>
    <a href="https://vunven.vn">← Quay về trang chủ</a>
  </div>
</body>
</html>`;
      
      return new NextResponse(errorHtml, {
        status: 404,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
        },
      });
    }
    
    const html = await response.text();
    
    // Return HTML trực tiếp
    return new NextResponse(html, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
      },
    });
    
  } catch (error) {
    return new NextResponse('Server Error', { status: 500 });
  }
}
