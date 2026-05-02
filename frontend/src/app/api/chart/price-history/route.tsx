import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';

export const runtime = 'edge';

// Format price to VN format
function formatPrice(price: number): string {
  return price.toLocaleString('vi-VN') + 'đ';
}

function formatPriceShort(price: number): string {
  if (price >= 1000000) {
    return (price / 1000000).toFixed(0) + 'M';
  }
  return (price / 1000).toFixed(0) + 'k';
}

// Generate smooth curve path using monotone cubic interpolation (like Recharts)
function generateSmoothPath(points: { x: number; y: number }[]): string {
  if (points.length < 2) return '';
  
  // Monotone cubic Hermite interpolation
  const n = points.length;
  const dx: number[] = [];
  const dy: number[] = [];
  const m: number[] = [];
  
  // Calculate slopes
  for (let i = 0; i < n - 1; i++) {
    dx.push(points[i + 1].x - points[i].x);
    dy.push(points[i + 1].y - points[i].y);
    m.push(dy[i] / dx[i]);
  }
  
  // Calculate tangents
  const tangents: number[] = [m[0]];
  for (let i = 1; i < n - 1; i++) {
    if (m[i - 1] * m[i] <= 0) {
      tangents.push(0);
    } else {
      tangents.push((m[i - 1] + m[i]) / 2);
    }
  }
  tangents.push(m[n - 2]);
  
  // Apply monotonicity constraints
  for (let i = 0; i < n - 1; i++) {
    if (Math.abs(m[i]) < 1e-10) {
      tangents[i] = 0;
      tangents[i + 1] = 0;
    } else {
      const alpha = tangents[i] / m[i];
      const beta = tangents[i + 1] / m[i];
      const s = alpha * alpha + beta * beta;
      if (s > 9) {
        const t = 3 / Math.sqrt(s);
        tangents[i] = t * alpha * m[i];
        tangents[i + 1] = t * beta * m[i];
      }
    }
  }
  
  // Build path
  let path = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < n - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const d = dx[i] / 3;
    const cp1x = p0.x + d;
    const cp1y = p0.y + d * tangents[i];
    const cp2x = p1.x - d;
    const cp2y = p1.y - d * tangents[i + 1];
    path += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p1.x} ${p1.y}`;
  }
  
  return path;
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  
  // Get parameters
  const productName = searchParams.get('name') || 'Sản phẩm';
  const currentPrice = parseInt(searchParams.get('currentPrice') || '0');
  const originalPrice = parseInt(searchParams.get('originalPrice') || '0');
  const lowestPrice = parseInt(searchParams.get('lowestPrice') || '0');
  const highestPrice = parseInt(searchParams.get('highestPrice') || '0');
  const discount = parseInt(searchParams.get('discount') || '0');
  const rating = parseFloat(searchParams.get('rating') || '0');
  const sold = searchParams.get('sold') || '0';
  const location = searchParams.get('location') || '';
  const pricesJson = searchParams.get('prices') || '[]';
  const datesJson = searchParams.get('dates') || '[]';
  const shortUrl = searchParams.get('shortUrl') || '';
  
  // Scale factor for higher resolution (1 = 1200px, 2 = 2400px for HD)
  const scale = Math.min(Math.max(parseFloat(searchParams.get('scale') || '1'), 1), 3);
  
  let prices: number[] = [];
  let dates: string[] = [];
  try {
    prices = JSON.parse(pricesJson);
    dates = JSON.parse(datesJson);
  } catch (e) {
    prices = [];
    dates = [];
  }

  // Base dimensions (will be multiplied by scale)
  const baseWidth = 1200;
  const baseHeight = 870;
  const width = Math.round(baseWidth * scale);
  const height = Math.round(baseHeight * scale);

  // Chart dimensions (scaled)
  const chartWidth = Math.round(1050 * scale);
  const chartHeight = Math.round(240 * scale);
  
  // Scale helper function for all dimensions
  const s = (size: number) => Math.round(size * scale);
  
  // Calculate Y axis range - start from 0, max is rounded up maxPrice
  const maxPrice = Math.max(...prices, highestPrice, currentPrice);
  const maxY = Math.ceil(maxPrice / 10000) * 10000 || 300000;
  const yTicks = [0, maxY * 0.25, maxY * 0.5, maxY * 0.75, maxY];
  
  // Generate X-axis labels (show ~6 dates evenly distributed)
  const xLabels: { label: string; x: number }[] = [];
  if (dates.length > 0) {
    const numLabels = Math.min(6, dates.length);
    const step = Math.max(1, Math.floor((dates.length - 1) / (numLabels - 1)));
    for (let i = 0; i < dates.length; i += step) {
      if (xLabels.length < numLabels) {
        xLabels.push({
          label: dates[i],
          x: (i / (dates.length - 1)) * chartWidth,
        });
      }
    }
    // Always include last date
    if (dates.length > 1 && xLabels[xLabels.length - 1]?.label !== dates[dates.length - 1]) {
      xLabels.push({
        label: dates[dates.length - 1],
        x: chartWidth,
      });
    }
  }
  
  // Variation percentage
  const variation = highestPrice > 0 ? Math.round(((highestPrice - lowestPrice) / highestPrice) * 100) : 0;
  
  // Filter out invalid prices (0 or null) - replace with previous valid price
  const cleanedPrices: number[] = [];
  let lastValidPrice = currentPrice;
  for (let i = 0; i < prices.length; i++) {
    if (prices[i] > 0) {
      cleanedPrices.push(prices[i]);
      lastValidPrice = prices[i];
    } else {
      cleanedPrices.push(lastValidPrice);
    }
  }
  
  // Generate smooth SVG path
  let pathD = '';
  let areaD = '';
  
  if (cleanedPrices.length > 1) {
    const points = cleanedPrices.map((price, index) => {
      const x = (index / (cleanedPrices.length - 1)) * chartWidth;
      const y = chartHeight - (price / maxY) * chartHeight;
      return { x, y };
    });

    // Use smooth curve instead of straight lines
    pathD = generateSmoothPath(points);
    // Area path: smooth line + bottom rectangle
    areaD = `${pathD} L ${chartWidth} ${chartHeight} L 0 ${chartHeight} Z`;
  }

  // Price change
  const priceChange = prices.length > 1 
    ? Math.round(((currentPrice - prices[0]) / prices[0]) * 100) 
    : 0;

  // QR Code URL
  const qrCodeUrl = shortUrl ? `https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(shortUrl)}&color=166534&bgcolor=ffffff` : '';

  return new ImageResponse(
    (
      <div
        style={{
          width: `${width}px`,
          height: `${height}px`,
          display: 'flex',
          flexDirection: 'column',
          background: 'linear-gradient(180deg, #fafafa 0%, #ffffff 100%)',
          fontFamily: 'system-ui, sans-serif',
          padding: `${Math.round(28 * scale)}px ${Math.round(36 * scale)}px`,
        }}
      >
        {/* Header with Logo */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            marginBottom: `${s(24)}px`,
          }}
        >
          <img 
            src="https://vunven.vn/vunven.svg" 
            width={s(160)}
            height={s(52)}
            style={{ objectFit: 'contain' }}
          />
          <div style={{ width: `${s(2)}px`, height: `${s(36)}px`, backgroundColor: '#e5e7eb', marginLeft: `${s(20)}px`, marginRight: `${s(20)}px` }} />
          <span style={{ fontSize: `${s(24)}px`, fontWeight: '500', color: '#6b7280' }}>
            Lịch sử giá sản phẩm
          </span>
        </div>

        {/* Product Info Row - QR + Info */}
        <div style={{ display: 'flex', gap: `${s(24)}px`, marginBottom: `${s(20)}px` }}>
          
          {/* QR Code */}
          {shortUrl && (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                padding: `${s(16)}px`,
                backgroundColor: '#ffffff',
                borderRadius: `${s(16)}px`,
                boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
                border: '1px solid #f0f0f0',
              }}
            >
              <img 
                src={qrCodeUrl}
                width={s(100)}
                height={s(100)}
                style={{ borderRadius: `${s(8)}px` }}
              />
              <span style={{ fontSize: `${s(11)}px`, color: '#16a34a', fontWeight: '600', marginTop: `${s(10)}px` }}>
                Quét để mua
              </span>
              <span style={{ fontSize: `${s(10)}px`, color: '#9ca3af', marginTop: `${s(2)}px` }}>
                với hạt gạo thưởng
              </span>
            </div>
          )}

          {/* Product Info */}
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              padding: `${s(20)}px ${s(24)}px`,
              backgroundColor: '#ffffff',
              borderRadius: `${s(16)}px`,
              boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
              border: '1px solid #f5f5f5',
            }}
          >
            <div style={{ 
              fontSize: `${s(22)}px`, 
              fontWeight: '600', 
              color: '#1f2937', 
              lineHeight: '1.3',
              marginBottom: `${s(12)}px`,
            }}>
              {productName.length > 90 ? productName.substring(0, 90) + '...' : productName}
            </div>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: `${s(14)}px` }}>
              <span style={{ fontSize: `${s(32)}px`, fontWeight: 'bold', color: '#ea580c' }}>
                {formatPrice(currentPrice)}
              </span>
              {discount > 0 && originalPrice > 0 && (
                <>
                  <span style={{ fontSize: `${s(18)}px`, color: '#9ca3af', textDecoration: 'line-through' }}>
                    {formatPrice(originalPrice)}
                  </span>
                  <span style={{ 
                    background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                    color: 'white', 
                    padding: `${s(5)}px ${s(12)}px`, 
                    borderRadius: `${s(6)}px`,
                    fontSize: `${s(16)}px`,
                    fontWeight: '600'
                  }}>
                    -{discount}%
                  </span>
                </>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: `${s(24)}px`, marginTop: `${s(12)}px`, fontSize: `${s(15)}px`, color: '#6b7280' }}>
              {rating > 0 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: `${s(5)}px` }}>
                  <span style={{ color: '#fbbf24', fontSize: `${s(18)}px` }}>★</span>
                  <span style={{ fontWeight: '500' }}>{rating.toFixed(2)}</span>
                  <span style={{ color: '#9ca3af' }}>({sold})</span>
                </div>
              )}
              {sold && (
                <div style={{ display: 'flex', alignItems: 'center', gap: `${s(5)}px` }}>
                  <span>📦</span>
                  <span>Đã bán {sold}</span>
                </div>
              )}
              {location && (
                <div style={{ display: 'flex', alignItems: 'center', gap: `${s(5)}px` }}>
                  <span>📍</span>
                  <span>{location}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Price Stats Grid - 4 columns */}
        <div style={{ display: 'flex', gap: `${s(14)}px`, marginBottom: `${s(18)}px` }}>
          <div style={{
            flex: 1,
            background: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)',
            borderRadius: `${s(14)}px`,
            padding: `${s(14)}px ${s(12)}px`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            border: '1px solid #e2e8f0',
          }}>
            <span style={{ fontSize: `${s(11)}px`, color: '#64748b', textTransform: 'uppercase', fontWeight: '600', letterSpacing: '0.5px' }}>Hiện tại</span>
            <span style={{ fontSize: `${s(20)}px`, fontWeight: 'bold', color: '#1e293b', marginTop: `${s(6)}px` }}>
              {formatPrice(currentPrice)}
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: `${s(3)}px`, marginTop: `${s(6)}px`, color: priceChange <= 0 ? '#22c55e' : '#ef4444' }}>
              <span style={{ fontSize: `${s(14)}px` }}>{priceChange <= 0 ? '↘' : '↗'}</span>
              <span style={{ fontSize: `${s(11)}px`, fontWeight: '600' }}>{priceChange <= 0 ? 'Giảm' : 'Tăng'}</span>
            </div>
          </div>
          
          <div style={{
            flex: 1,
            background: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)',
            borderRadius: `${s(14)}px`,
            padding: `${s(14)}px ${s(12)}px`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            border: '1px solid #bbf7d0',
          }}>
            <span style={{ fontSize: `${s(11)}px`, color: '#166534', textTransform: 'uppercase', fontWeight: '600', letterSpacing: '0.5px' }}>Thấp nhất</span>
            <span style={{ fontSize: `${s(20)}px`, fontWeight: 'bold', color: '#15803d', marginTop: `${s(6)}px` }}>
              {formatPrice(lowestPrice)}
            </span>
          </div>
          
          <div style={{
            flex: 1,
            background: 'linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%)',
            borderRadius: `${s(14)}px`,
            padding: `${s(14)}px ${s(12)}px`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            border: '1px solid #fecaca',
          }}>
            <span style={{ fontSize: `${s(11)}px`, color: '#991b1b', textTransform: 'uppercase', fontWeight: '600', letterSpacing: '0.5px' }}>Cao nhất</span>
            <span style={{ fontSize: `${s(20)}px`, fontWeight: 'bold', color: '#dc2626', marginTop: `${s(6)}px` }}>
              {formatPrice(highestPrice)}
            </span>
          </div>
          
          <div style={{
            flex: 1,
            background: 'linear-gradient(135deg, #fff7ed 0%, #ffedd5 100%)',
            borderRadius: `${s(14)}px`,
            padding: `${s(14)}px ${s(12)}px`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            border: '1px solid #fed7aa',
          }}>
            <span style={{ fontSize: `${s(11)}px`, color: '#9a3412', textTransform: 'uppercase', fontWeight: '600', letterSpacing: '0.5px' }}>Biến động</span>
            <span style={{ fontSize: `${s(20)}px`, fontWeight: 'bold', color: '#ea580c', marginTop: `${s(6)}px` }}>
              {variation}%
            </span>
          </div>
        </div>

        {/* Chart Area - Full Width */}
        <div style={{ 
          flex: 1, 
          display: 'flex',
          flexDirection: 'column',
          backgroundColor: '#ffffff',
          borderRadius: `${s(16)}px`,
          padding: `${s(20)}px ${s(24)}px`,
          boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
          border: '1px solid #f5f5f5',
        }}>
          <div style={{ display: 'flex', flex: 1 }}>
            {/* Y-Axis Labels */}
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              paddingRight: `${s(12)}px`,
              height: `${s(280)}px`,
            }}>
              {yTicks.slice().reverse().map((tick, i) => (
                <span key={i} style={{ fontSize: `${s(13)}px`, color: '#94a3b8', textAlign: 'right', width: `${s(48)}px`, fontWeight: '500' }}>
                  {formatPriceShort(tick)}
                </span>
              ))}
            </div>

            {/* Chart SVG */}
            <div style={{ flex: 1, display: 'flex' }}>
              <svg 
                width={s(1020)} 
                height={s(280)}
                viewBox={`0 0 ${s(1020)} ${s(280)}`}
              >
                {/* Horizontal grid lines */}
                {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => (
                  <line
                    key={i}
                    x1="0"
                    y1={s(280) * (1 - ratio)}
                    x2={s(1020)}
                    y2={s(280) * (1 - ratio)}
                    stroke="#f1f5f9"
                    strokeWidth="1"
                    strokeDasharray="6 4"
                  />
                ))}
                
                {/* Gradient */}
                <defs>
                  <linearGradient id="colorPriceInline" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f97316" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#f97316" stopOpacity="0.02" />
                  </linearGradient>
                </defs>
                
                {/* Area fill */}
                {prices.length > 1 && (
                  <path 
                    d={`${generateSmoothPath(prices.map((price, index) => ({
                      x: (index / (prices.length - 1)) * s(1020),
                      y: s(280) - (price / maxY) * s(280),
                    })))} L ${s(1020)} ${s(280)} L 0 ${s(280)} Z`} 
                    fill="url(#colorPriceInline)" 
                  />
                )}
                
                {/* Line */}
                {prices.length > 1 && (
                  <path
                    d={generateSmoothPath(prices.map((price, index) => ({
                      x: (index / (prices.length - 1)) * s(1020),
                      y: s(280) - (price / maxY) * s(280),
                    })))}
                    fill="none"
                    stroke="#f97316"
                    strokeWidth={s(3)}
                    strokeLinecap="round"
                  />
                )}
              </svg>
            </div>
          </div>
          
          {/* X-Axis Labels */}
          <div style={{
            display: 'flex',
            marginLeft: `${s(60)}px`,
            marginTop: `${s(12)}px`,
            width: `${s(1020)}px`,
            height: `${s(22)}px`,
            position: 'relative',
          }}>
            {xLabels.map((item, i) => (
              <div key={i} style={{ 
                position: 'absolute',
                left: `${(item.x / chartWidth) * s(1020)}px`,
                fontSize: `${s(12)}px`, 
                color: '#94a3b8',
                fontWeight: '500',
                whiteSpace: 'nowrap',
                transform: i === 0 ? 'translateX(0)' : i === xLabels.length - 1 ? 'translateX(-100%)' : 'translateX(-50%)',
              }}>
                {item.label}
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: `${s(16)}px`,
            paddingTop: `${s(14)}px`,
            borderTop: '1px solid #f0f0f0',
          }}
        >
          {shortUrl && (
            <div style={{ display: 'flex', alignItems: 'center', gap: `${s(8)}px` }}>
              <span style={{ fontSize: `${s(15)}px` }}>🎁</span>
              <span style={{ fontSize: `${s(14)}px`, color: '#6b7280' }}>Link nhận hạt gạo:</span>
              <span style={{ fontSize: `${s(14)}px`, color: '#16a34a', fontWeight: '600' }}>{shortUrl}</span>
            </div>
          )}
          <span style={{ fontSize: `${s(13)}px`, color: '#9ca3af' }}>
            Nguồn: vunven.vn • Chỉ mang tính tham khảo
          </span>
        </div>
      </div>
    ),
    {
      width,
      height,
      // Use higher quality for crisp rendering
      headers: {
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    }
  );
}
