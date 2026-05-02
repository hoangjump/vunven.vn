import { Injectable } from '@nestjs/common';
import {
  GenerateWrappedDto,
  ShopeeStatsDto,
  WrappedCardResponseDto,
  WrappedCardTheme,
} from './dto';
import { randomBytes } from 'crypto';

/**
 * Wrapped Service
 *
 * Generate "Year in Review" cards - giống Spotify Wrapped
 * Sử dụng SVG template để tạo card có thể export PNG
 */
@Injectable()
export class WrappedService {
  /**
   * In-memory cache cho wrapped cards (production nên dùng Redis)
   * Key: short code, Value: { data, createdAt }
   */
  private wrappedCache: Map<
    string,
    { data: GenerateWrappedDto; createdAt: Date }
  > = new Map();

  /**
   * Cache expiry time (24 hours)
   */
  private readonly CACHE_EXPIRY_MS = 24 * 60 * 60 * 1000;

  /**
   * Tạo wrapped card và trả về short code
   */
  async createWrappedCard(data: GenerateWrappedDto): Promise<string> {
    // Generate random 8-char code
    const code = randomBytes(4).toString('hex');

    // Store in cache
    this.wrappedCache.set(code, {
      data,
      createdAt: new Date(),
    });

    // Cleanup old entries
    this.cleanupExpiredCards();

    return code;
  }

  /**
   * Lấy wrapped data bằng short code
   */
  async getWrappedByCode(code: string): Promise<GenerateWrappedDto | null> {
    const entry = this.wrappedCache.get(code);

    if (!entry) {
      return null;
    }

    // Check expiry
    const now = new Date();
    if (now.getTime() - entry.createdAt.getTime() > this.CACHE_EXPIRY_MS) {
      this.wrappedCache.delete(code);
      return null;
    }

    return entry.data;
  }

  /**
   * Cleanup expired cards
   */
  private cleanupExpiredCards(): void {
    const now = new Date();
    for (const [code, entry] of this.wrappedCache.entries()) {
      if (now.getTime() - entry.createdAt.getTime() > this.CACHE_EXPIRY_MS) {
        this.wrappedCache.delete(code);
      }
    }
  }

  /**
   * Theme colors configuration
   */
  private readonly themeColors: Record<
    WrappedCardTheme,
    {
      background: string;
      cardBg: string;
      text: string;
      accent: string;
      decorPrimary: string;
      decorSecondary: string;
      decorTertiary: string;
    }
  > = {
    [WrappedCardTheme.SUNRISE]: {
      background: '#0a1628',
      cardBg: '#FFFFFF', // Trắng sạch
      text: '#1a1a2e',
      accent: '#FF6B35', // VunVen orange
      decorPrimary: '#FF6B35', // Orange
      decorSecondary: '#6366F1', // Purple
      decorTertiary: '#D63384', // Pink
    },
    [WrappedCardTheme.BLACK]: {
      background: '#050712',
      cardBg: '#121212',
      text: '#FFFFFF',
      accent: '#1DB954',
      decorPrimary: '#1DB954',
      decorSecondary: '#1DB954',
      decorTertiary: '#1DB954',
    },
    [WrappedCardTheme.BLACK_NEW]: {
      background: '#050712',
      cardBg: '#191919',
      text: '#FFFFFF',
      accent: '#7C5DFF',
      decorPrimary: '#7C5DFF',
      decorSecondary: '#38BDF8',
      decorTertiary: '#7C5DFF',
    },
    [WrappedCardTheme.WHITE_NEW]: {
      background: '#F5F5F5',
      cardBg: '#FFFFFF',
      text: '#2B2118',
      accent: '#7C5DFF',
      decorPrimary: '#7C5DFF',
      decorSecondary: '#38BDF8',
      decorTertiary: '#FF6B35',
    },
    [WrappedCardTheme.PURPLE]: {
      background: '#1A0A2E',
      cardBg: '#2D1B4E',
      text: '#FFFFFF',
      accent: '#A855F7',
      decorPrimary: '#A855F7',
      decorSecondary: '#EC4899',
      decorTertiary: '#A855F7',
    },
    [WrappedCardTheme.PINK]: {
      background: '#2D0A1A',
      cardBg: '#4A1028',
      text: '#FFFFFF',
      accent: '#EC4899',
      decorPrimary: '#EC4899',
      decorSecondary: '#F472B6',
      decorTertiary: '#EC4899',
    },
    [WrappedCardTheme.VUNVEN]: {
      background: '#0F172A',
      cardBg: '#1E293B',
      text: '#FFFFFF',
      accent: '#FF6B35',
      decorPrimary: '#FF6B35',
      decorSecondary: '#FFB800',
      decorTertiary: '#FF6B35',
    },
  };

  /**
   * Generate mock Shopee stats for demo
   */
  async getShopeeStats(userId?: string): Promise<ShopeeStatsDto> {
    // TODO: Integrate với Shopee API để lấy real data
    // Hiện tại trả về mock data cho demo
    return {
      totalSpent: '15.500.000',
      totalOrders: 156,
      totalProducts: 423,
      totalDiscountSaved: '2.350.000',
      totalSaved: '3.150.000',
      potentialCashback: '1.550.000',
      avgCashbackPercent: '10%',
    };
  }

  /**
   * Generate Wrapped card HTML
   */
  async generateCard(
    data: GenerateWrappedDto,
  ): Promise<WrappedCardResponseDto> {
    const theme = data.theme || WrappedCardTheme.SUNRISE;
    const colors = this.themeColors[theme];
    const platform = data.platform || 'Shopee';

    const htmlSource = this.generateSunriseCardHtml(data, colors, platform);

    return {
      imageUrl: '', // TODO: Upload to R2 and return URL
      imageBase64: '', // TODO: Use Puppeteer to convert to PNG
      theme,
      htmlSource,
    };
  }

  /**
   * Generate Sunrise theme card HTML (matching the yellow design)
   */
  private generateSunriseCardHtml(
    data: GenerateWrappedDto,
    colors: (typeof this.themeColors)[WrappedCardTheme],
    platform: string,
  ): string {
    // Default avatar nếu không có
    const avatarUrl = data.avatarUrl || 'https://vunven.vn/logo-vunven.svg';
    const username = data.username || 'Bạn';

    // QR Code URL với nền trắng
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=80x80&data=https://vunven.vn&bgcolor=FFFFFF&color=1a1a2e`;

    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700;800;900&display=swap" rel="stylesheet">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    
    body {
      font-family: 'Montserrat', sans-serif;
      background: ${colors.background};
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      padding: 20px;
    }
    
    .wrapped-card {
      width: 400px;
      background: ${colors.cardBg};
      border-radius: 24px;
      overflow: hidden;
      position: relative;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
    }
    
    /* Top section with avatar */
    .card-top {
      position: relative;
      padding: 30px;
      display: flex;
      flex-direction: column;
      align-items: center;
      background: linear-gradient(180deg, #f8f9fa 0%, ${colors.cardBg} 100%);
    }
    
    /* Avatar frame */
    .avatar-wrapper {
      position: relative;
      width: 120px;
      height: 120px;
      margin-bottom: 15px;
    }
    
    .avatar-ring {
      position: absolute;
      inset: -6px;
      border-radius: 50%;
      background: linear-gradient(135deg, #FF6B35 0%, #D63384 50%, #6366F1 100%);
      animation: rotate 4s linear infinite;
    }
    
    @keyframes rotate {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }
    
    .avatar-img {
      position: relative;
      width: 100%;
      height: 100%;
      border-radius: 50%;
      object-fit: cover;
      border: 4px solid ${colors.cardBg};
      background: #f8f9fa;
    }
    
    .username {
      font-size: 20px;
      font-weight: 800;
      color: ${colors.text};
      text-align: center;
      margin-bottom: 8px;
    }
    
    .platform-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: #EE4D2D;
      padding: 6px 14px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 600;
      color: white;
    }
    
    .platform-badge img {
      width: 16px;
      height: 16px;
      filter: brightness(0) invert(1);
    }
    
    /* Stats section */
    .card-content {
      padding: 20px 25px 25px;
      color: ${colors.text};
    }
    
    .stat-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      margin-bottom: 20px;
    }
    
    .stat-box {
      background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
      border-radius: 16px;
      padding: 16px 12px;
      text-align: center;
      border: 1px solid rgba(0,0,0,0.05);
    }
    
    .stat-box.full {
      grid-column: 1 / -1;
    }
    
    .stat-value {
      font-size: 24px;
      font-weight: 900;
      color: ${colors.text};
      line-height: 1.2;
    }
    
    .stat-value.highlight {
      color: #D63384;
    }
    
    .stat-value.success {
      color: #198754;
    }
    
    .stat-label {
      font-size: 10px;
      font-weight: 700;
      color: #6c757d;
      text-transform: uppercase;
      margin-top: 6px;
      letter-spacing: 0.5px;
    }
    
    /* Highlight boxes */
    .highlight-box {
      background: linear-gradient(135deg, #FF6B35 0%, #D63384 100%);
      border-radius: 16px;
      padding: 18px;
      margin-bottom: 12px;
      color: white;
      text-align: center;
      box-shadow: 0 8px 25px -5px rgba(255, 107, 53, 0.4);
    }
    
    .highlight-box .label {
      font-size: 11px;
      font-weight: 700;
      opacity: 0.95;
      margin-bottom: 6px;
      letter-spacing: 0.5px;
    }
    
    .highlight-box .value {
      font-size: 22px;
      font-weight: 900;
    }
    
    .cashback-box {
      background: linear-gradient(135deg, #198754 0%, #20c997 100%);
      border-radius: 16px;
      padding: 18px;
      margin-bottom: 15px;
      color: white;
      text-align: center;
      box-shadow: 0 8px 25px -5px rgba(25, 135, 84, 0.4);
    }
    
    .cashback-box .label {
      font-size: 11px;
      font-weight: 700;
      opacity: 0.95;
      margin-bottom: 6px;
      letter-spacing: 0.5px;
    }
    
    .cashback-box .value {
      font-size: 20px;
      font-weight: 900;
    }
    
    /* CTA section */
    .cta-section {
      display: flex;
      align-items: center;
      gap: 15px;
      padding: 16px;
      background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
      border-radius: 16px;
      border: 1px solid rgba(0,0,0,0.05);
    }
    
    .qr-code {
      width: 70px;
      height: 70px;
      border-radius: 10px;
      background: white;
      padding: 5px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    }
    
    .qr-code img {
      width: 100%;
      height: 100%;
    }
    
    .cta-text {
      flex: 1;
    }
    
    .cta-text .title {
      font-size: 12px;
      font-weight: 600;
      color: #6c757d;
      margin-bottom: 4px;
    }
    
    .cta-text .link {
      font-size: 18px;
      font-weight: 900;
      color: #FF6B35;
    }
    
    /* Footer */
    .footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 15px 25px;
      background: linear-gradient(135deg, #1a1a2e 0%, #2d2d44 100%);
    }
    
    .footer-logo {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    
    .footer-logo img {
      height: 22px;
      filter: brightness(0) invert(1);
    }
    
    .footer-wrapped {
      font-size: 13px;
      font-weight: 800;
      color: rgba(255,255,255,0.7);
      letter-spacing: 3px;
    }
  </style>
</head>
<body>
  <div class="wrapped-card">
    <!-- Top section with avatar -->
    <div class="card-top">
      <div class="avatar-wrapper">
        <div class="avatar-ring"></div>
        <img class="avatar-img" src="${avatarUrl}" alt="Avatar" onerror="this.src='https://vunven.vn/logo-vunven.svg'">
      </div>
      <div class="username">${username}</div>
      <div class="platform-badge">
        <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/0/0e/Shopee_logo.svg/512px-Shopee_logo.svg.png" alt="${platform}">
        <span>${platform}</span>
      </div>
    </div>
    
    <!-- Stats content -->
    <div class="card-content">
      <div class="stat-grid">
        <div class="stat-box">
          <div class="stat-value">${data.totalSpent}</div>
          <div class="stat-label">Đã chi tiêu (vnđ)</div>
        </div>
        <div class="stat-box">
          <div class="stat-value">${data.totalOrders}</div>
          <div class="stat-label">Đơn hàng</div>
        </div>
        <div class="stat-box">
          <div class="stat-value">${data.totalProducts}</div>
          <div class="stat-label">Sản phẩm</div>
        </div>
        <div class="stat-box">
          <div class="stat-value">${data.totalDiscountSaved}</div>
          <div class="stat-label">Tiết kiệm (vnđ)</div>
        </div>
      </div>
      
      <div class="highlight-box">
        <div class="label">💰 TỔNG TIẾT KIỆM</div>
        <div class="value">${data.totalSaved} vnđ</div>
      </div>
      
      <div class="cashback-box">
        <div class="label">🎁 NẾU MUA QUA VUN VÉN, BẠN NHẬN THÊM</div>
        <div class="value">${data.potentialCashback} vnđ</div>
      </div>
      
      <div class="cta-section">
        <div class="qr-code">
          <img src="${qrUrl}" alt="QR Code">
        </div>
        <div class="cta-text">
          <div class="title">👉 Mua sắm hạt gạo thưởng đến 50% tại:</div>
          <div class="link">vunven.vn</div>
        </div>
      </div>
    </div>
    
    <!-- Footer -->
    <div class="footer">
      <div class="footer-logo">
        <img src="https://vunven.vn/logo-vunven.svg" alt="VunVen">
      </div>
      <div class="footer-wrapped">WRAPPED</div>
    </div>
  </div>
</body>
</html>
    `.trim();
  }

  /**
   * Format number with Vietnamese locale
   */
  formatCurrency(value: number): string {
    return value.toLocaleString('vi-VN');
  }
}
