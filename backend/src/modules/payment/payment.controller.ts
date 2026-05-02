import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  Query,
  Headers,
  UseGuards,
  Req,
  Logger,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { PaymentService } from './payment.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';

@ApiTags('payment')
@Controller('payment')
export class PaymentController {
  private readonly logger = new Logger(PaymentController.name);

  constructor(
    private readonly paymentService: PaymentService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Create payment — returns bank info + QR for transfer
   */
  @Post('create')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Tạo thanh toán — trả STK + QR chuyển khoản' })
  async createPayment(
    @Req() req: { user: { userId: number } },
    @Body() dto: CreatePaymentDto,
  ) {
    return this.paymentService.createPaymentLink(req.user.userId, dto);
  }

  /**
   * SePay webhook — LUÔN trả 200 (kể cả lỗi, reject, duplicate)
   * SePay gửi header: Authorization: Apikey {secret}
   */
  @Post('sepay-webhook')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'SePay webhook — xác nhận chuyển khoản' })
  async sepayWebhook(
    @Body() payload: Record<string, unknown>,
    @Headers('authorization') authHeader?: string,
  ) {
    // Verify SePay secret
    const secret = this.configService.get<string>('SEPAY_IPN_SECRET', '');
    if (secret) {
      const token = (authHeader || '').replace(/^Apikey\s+/i, '').trim();
      if (token !== secret) {
        this.logger.warn('SePay webhook: invalid secret');
        return { success: false }; // Always 200
      }
    }

    try {
      return await this.paymentService.handleSepayWebhook(
        payload as Record<string, unknown>,
      );
    } catch (err) {
      this.logger.error(`SePay webhook error: ${err.message}`);
      return { success: false }; // Always 200 — never 5xx
    }
  }

  /**
   * Legacy webhook path — redirect to sepay-webhook
   */
  @Post('webhook')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Webhook thanh toán (legacy → sepay)' })
  async webhook(
    @Body() payload: Record<string, unknown>,
    @Headers('authorization') authHeader?: string,
  ) {
    return this.sepayWebhook(payload, authHeader);
  }

  /**
   * Check payment status (frontend polling every 3s)
   */
  @Get('check/:orderCode')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Poll trạng thái thanh toán' })
  async checkPayment(@Param('orderCode') orderCode: string) {
    const payment = await this.paymentService.getPaymentByOrderCode(orderCode);
    return {
      success: true,
      data: {
        orderCode: payment.orderCode,
        status: payment.paymentStatus,
        amount: payment.amount,
        paidAt: payment.paidAt,
      },
    };
  }

  /**
   * Get payment details
   */
  @Get(':orderCode')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Lấy thông tin thanh toán' })
  async getPayment(@Param('orderCode') orderCode: string) {
    return this.paymentService.getPaymentByOrderCode(orderCode);
  }

  /**
   * List user payments
   */
  @Get('user/list')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Danh sách thanh toán' })
  async getUserPayments(
    @Req() req: { user: { userId: number } },
    @Query('page') page = 1,
    @Query('limit') limit = 20,
  ) {
    return this.paymentService.getUserPayments(
      req.user.userId,
      Number(page),
      Number(limit),
    );
  }

  /**
   * Cancel pending payment
   */
  @Post(':orderCode/cancel')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Hủy thanh toán' })
  async cancelPayment(
    @Req() req: { user: { userId: number } },
    @Param('orderCode') orderCode: string,
  ) {
    await this.paymentService.cancelPayment(orderCode, req.user.userId);
    return { success: true, message: 'Đã hủy thanh toán' };
  }
}
