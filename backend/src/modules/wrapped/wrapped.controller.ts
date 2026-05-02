import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  Param,
  Res,
  Header,
  NotFoundException,
} from '@nestjs/common';
import { Response } from 'express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiQuery,
  ApiParam,
} from '@nestjs/swagger';
import { WrappedService } from './wrapped.service';
import {
  GenerateWrappedDto,
  ShopeeStatsDto,
  WrappedCardResponseDto,
  WrappedCardTheme,
} from './dto';

/**
 * Wrapped Controller
 *
 * API endpoints để generate "Year in Review" cards
 * Giống Spotify Wrapped nhưng cho shopping stats
 */
@ApiTags('Wrapped')
@Controller('wrapped')
export class WrappedController {
  constructor(private readonly wrappedService: WrappedService) {}

  /**
   * GET /wrapped/shopee-stats
   * Lấy thống kê Shopee của user (mock data hiện tại)
   */
  @Get('shopee-stats')
  @ApiOperation({ summary: 'Lấy thống kê Shopee' })
  @ApiResponse({
    status: 200,
    description: 'Thống kê Shopee',
    type: ShopeeStatsDto,
  })
  async getShopeeStats(
    @Query('userId') userId?: string,
  ): Promise<ShopeeStatsDto> {
    return this.wrappedService.getShopeeStats(userId);
  }

  /**
   * POST /wrapped/create
   * Tạo wrapped card và trả về short code
   */
  @Post('create')
  @ApiOperation({ summary: 'Tạo wrapped card và trả về short code' })
  @ApiResponse({ status: 200, description: 'Short code để xem card' })
  async createWrapped(
    @Body() data: GenerateWrappedDto,
  ): Promise<{ success: boolean; code: string; url: string }> {
    const code = await this.wrappedService.createWrappedCard(data);
    return {
      success: true,
      code,
      url: `https://vunven.vn/wrapped/${code}`,
    };
  }

  /**
   * GET /wrapped/view/:code
   * Xem wrapped card bằng short code
   */
  @Get('view/:code')
  @ApiOperation({ summary: 'Xem wrapped card bằng short code' })
  @ApiParam({ name: 'code', description: 'Short code của wrapped card' })
  @Header('Content-Type', 'text/html')
  @Header('X-Frame-Options', 'ALLOWALL')
  @Header('Content-Security-Policy', 'frame-ancestors *')
  async viewWrapped(
    @Param('code') code: string,
    @Res() res: Response,
  ): Promise<void> {
    const data = await this.wrappedService.getWrappedByCode(code);
    if (!data) {
      throw new NotFoundException('Wrapped card không tồn tại hoặc đã hết hạn');
    }

    const result = await this.wrappedService.generateCard(data);
    res.send(result.htmlSource);
  }

  /**
   * POST /wrapped/generate
   * Generate wrapped card từ data
   */
  @Post('generate')
  @ApiOperation({ summary: 'Generate wrapped card' })
  @ApiResponse({
    status: 200,
    description: 'Card data',
    type: WrappedCardResponseDto,
  })
  async generateCard(
    @Body() data: GenerateWrappedDto,
  ): Promise<WrappedCardResponseDto> {
    return this.wrappedService.generateCard(data);
  }

  /**
   * GET /wrapped/card/:theme
   * Get card HTML by theme (có thể render trực tiếp trong browser)
   */
  @Get('card/:theme')
  @ApiOperation({ summary: 'Get card HTML by theme' })
  @ApiParam({ name: 'theme', enum: WrappedCardTheme })
  @ApiQuery({ name: 'totalSpent', required: false, example: '15.500.000' })
  @ApiQuery({ name: 'totalOrders', required: false, example: '156' })
  @ApiQuery({ name: 'totalProducts', required: false, example: '423' })
  @ApiQuery({
    name: 'totalDiscountSaved',
    required: false,
    example: '2.350.000',
  })
  @ApiQuery({ name: 'totalSaved', required: false, example: '3.150.000' })
  @ApiQuery({
    name: 'potentialCashback',
    required: false,
    example: '1.550.000',
  })
  @ApiQuery({ name: 'platform', required: false, example: 'Shopee' })
  @Header('Content-Type', 'text/html')
  @Header('X-Frame-Options', 'ALLOWALL')
  @Header('Content-Security-Policy', 'frame-ancestors *')
  async getCardByTheme(
    @Param('theme') theme: WrappedCardTheme,
    @Query('totalSpent') totalSpent?: string,
    @Query('totalOrders') totalOrders?: string,
    @Query('totalProducts') totalProducts?: string,
    @Query('totalDiscountSaved') totalDiscountSaved?: string,
    @Query('totalSaved') totalSaved?: string,
    @Query('potentialCashback') potentialCashback?: string,
    @Query('platform') platform?: string,
    @Res() res?: Response,
  ): Promise<void> {
    const data: GenerateWrappedDto = {
      totalSpent: totalSpent || '15.500.000',
      totalOrders: parseInt(totalOrders || '156', 10),
      totalProducts: parseInt(totalProducts || '423', 10),
      totalDiscountSaved: totalDiscountSaved || '2.350.000',
      totalSaved: totalSaved || '3.150.000',
      potentialCashback: potentialCashback || '1.550.000',
      theme,
      platform: platform || 'Shopee',
    };

    const result = await this.wrappedService.generateCard(data);
    res.send(result.htmlSource);
  }

  /**
   * GET /wrapped/demo
   * Demo page với form để test
   */
  @Get('demo')
  @ApiOperation({ summary: 'Demo page' })
  @Header('Content-Type', 'text/html')
  async getDemoPage(@Res() res: Response): Promise<void> {
    const demoHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>VunVen Wrapped Generator - Demo</title>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: 'Inter', sans-serif;
      background: linear-gradient(135deg, #0F172A 0%, #1E293B 100%);
      min-height: 100vh;
      padding: 40px 20px;
      color: white;
    }
    .container {
      max-width: 1200px;
      margin: 0 auto;
      display: grid;
      grid-template-columns: 400px 1fr;
      gap: 40px;
    }
    h1 {
      grid-column: 1 / -1;
      text-align: center;
      font-size: 2.5rem;
      margin-bottom: 20px;
      background: linear-gradient(90deg, #FF6B35, #FFB800);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .form-panel {
      background: rgba(255,255,255,0.05);
      border-radius: 16px;
      padding: 24px;
      border: 1px solid rgba(255,255,255,0.1);
    }
    .form-group {
      margin-bottom: 16px;
    }
    label {
      display: block;
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 6px;
      color: rgba(255,255,255,0.7);
    }
    input, select {
      width: 100%;
      padding: 12px;
      border-radius: 8px;
      border: 1px solid rgba(255,255,255,0.2);
      background: rgba(0,0,0,0.3);
      color: white;
      font-size: 14px;
    }
    input:focus, select:focus {
      outline: none;
      border-color: #FF6B35;
    }
    button {
      width: 100%;
      padding: 14px;
      border-radius: 8px;
      border: none;
      background: linear-gradient(90deg, #FF6B35, #FFB800);
      color: white;
      font-weight: 700;
      font-size: 16px;
      cursor: pointer;
      margin-top: 10px;
      transition: transform 0.2s;
    }
    button:hover {
      transform: scale(1.02);
    }
    .preview-panel {
      display: flex;
      flex-direction: column;
      align-items: center;
    }
    .preview-title {
      font-size: 14px;
      text-transform: uppercase;
      letter-spacing: 1px;
      margin-bottom: 20px;
      color: rgba(255,255,255,0.5);
    }
    #preview-frame {
      width: 100%;
      height: 700px;
      border: none;
      border-radius: 16px;
      background: #0a1628;
    }
    .api-info {
      grid-column: 1 / -1;
      background: rgba(255,255,255,0.05);
      border-radius: 16px;
      padding: 24px;
      margin-top: 20px;
    }
    .api-info h3 {
      margin-bottom: 16px;
      color: #FF6B35;
    }
    .endpoint {
      background: rgba(0,0,0,0.3);
      padding: 12px 16px;
      border-radius: 8px;
      font-family: monospace;
      margin-bottom: 10px;
    }
    .method {
      background: #22C55E;
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 12px;
      font-weight: 700;
      margin-right: 10px;
    }
    .method.post { background: #3B82F6; }
  </style>
</head>
<body>
  <div class="container">
    <h1>🎁 VunVen Wrapped Generator</h1>
    
    <div class="form-panel">
      <h3 style="margin-bottom: 20px;">Nhập thông tin</h3>
      
      <div class="form-group">
        <label>Theme</label>
        <select id="theme">
          <option value="sunrise">☀️ Sunrise (Yellow)</option>
          <option value="black">🌙 Black Classic</option>
          <option value="black_new">🌑 Black New 2025</option>
          <option value="white_new">⚪ White Minimal</option>
          <option value="purple">💜 Purple</option>
          <option value="pink">💖 Pink</option>
          <option value="vunven">🧡 VunVen Orange</option>
        </select>
      </div>
      
      <div class="form-group">
        <label>Platform</label>
        <input type="text" id="platform" value="Shopee">
      </div>
      
      <div class="form-group">
        <label>Tổng tiền đã chi (VNĐ)</label>
        <input type="text" id="totalSpent" value="15.500.000">
      </div>
      
      <div class="form-group">
        <label>Số đơn hàng</label>
        <input type="number" id="totalOrders" value="156">
      </div>
      
      <div class="form-group">
        <label>Số sản phẩm</label>
        <input type="number" id="totalProducts" value="423">
      </div>
      
      <div class="form-group">
        <label>Tiền tiết kiệm từ mã giảm giá (VNĐ)</label>
        <input type="text" id="totalDiscountSaved" value="2.350.000">
      </div>
      
      <div class="form-group">
        <label>Tổng tiết kiệm (VNĐ)</label>
        <input type="text" id="totalSaved" value="3.150.000">
      </div>
      
      <div class="form-group">
        <label>Hạt gạo thưởng tiềm năng qua VunVen (VNĐ)</label>
        <input type="text" id="potentialCashback" value="1.550.000">
      </div>
      
      <button onclick="generateCard()">🎨 Generate Card</button>
    </div>
    
    <div class="preview-panel">
      <div class="preview-title">Preview</div>
      <iframe id="preview-frame"></iframe>
    </div>
    
    <div class="api-info">
      <h3>📡 API Endpoints</h3>
      
      <div class="endpoint">
        <span class="method">GET</span>
        /api/v1/wrapped/shopee-stats - Lấy thống kê Shopee
      </div>
      
      <div class="endpoint">
        <span class="method post">POST</span>
        /api/v1/wrapped/generate - Generate wrapped card
      </div>
      
      <div class="endpoint">
        <span class="method">GET</span>
        /api/v1/wrapped/card/:theme?params - Get card HTML trực tiếp
      </div>
      
      <div class="endpoint">
        <span class="method">GET</span>
        /api/v1/wrapped/demo - Trang demo này
      </div>
    </div>
  </div>
  
  <script>
    function generateCard() {
      const theme = document.getElementById('theme').value;
      const params = new URLSearchParams({
        totalSpent: document.getElementById('totalSpent').value,
        totalOrders: document.getElementById('totalOrders').value,
        totalProducts: document.getElementById('totalProducts').value,
        totalDiscountSaved: document.getElementById('totalDiscountSaved').value,
        totalSaved: document.getElementById('totalSaved').value,
        potentialCashback: document.getElementById('potentialCashback').value,
        platform: document.getElementById('platform').value,
      });
      
      const url = '/api/v1/wrapped/card/' + theme + '?' + params.toString();
      document.getElementById('preview-frame').src = url;
    }
    
    // Auto generate on load
    window.onload = generateCard;
  </script>
</body>
</html>
    `.trim();

    res.send(demoHtml);
  }
}
