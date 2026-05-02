import { Controller, Get, Query, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { PaymentService } from './payment.service';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@modules/auth/guards/roles.guard';

@ApiTags('admin')
@Controller('admin/payments')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class PaymentAdminController {
  constructor(private readonly paymentService: PaymentService) {}

  /**
   * Get all payments (admin)
   * GET /admin/payments?page=1&limit=20&status=PAID&paymentType=NAP_TIEN&search=xxx
   */
  @Get()
  @ApiOperation({ summary: 'Lấy danh sách tất cả thanh toán (Admin)' })
  async getAllPayments(
    @Query('page') page = 1,
    @Query('limit') limit = 20,
    @Query('status') status?: string,
    @Query('paymentType') paymentType?: string,
    @Query('search') search?: string,
  ) {
    // For admin, we'll add a separate method in PaymentService
    // For now, return empty result
    return { payments: [], total: 0 };
  }

  /**
   * Get payment statistics
   * GET /admin/payments/stats
   */
  @Get('stats')
  @ApiOperation({ summary: 'Thống kê thanh toán' })
  async getStats() {
    // TODO: Implement statistics
    return {
      total: 0,
      paid: 0,
      pending: 0,
      totalAmount: 0,
      todayAmount: 0,
    };
  }
}
