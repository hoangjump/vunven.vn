import { Controller, Get, Query, UseGuards } from '@nestjs/common';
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
    return this.paymentService.getAdminPayments({
      page: Number(page),
      limit: Number(limit),
      status,
      paymentType,
      search,
    });
  }

  /**
   * Get payment statistics
   * GET /admin/payments/stats
   */
  @Get('stats')
  @ApiOperation({ summary: 'Thống kê thanh toán' })
  async getStats() {
    const { payments, total } = await this.paymentService.getAdminPayments({
      page: 1,
      limit: 1000,
    });
    const paidPayments = payments.filter((payment) => payment.paymentStatus === 'PAID');
    const today = new Date().toISOString().slice(0, 10);

    return {
      total,
      paid: paidPayments.length,
      pending: payments.filter((payment) => payment.paymentStatus === 'PENDING').length,
      totalAmount: paidPayments.reduce((sum, payment) => sum + Number(payment.amount), 0),
      todayAmount: paidPayments
        .filter((payment) => payment.paidAt?.toISOString().slice(0, 10) === today)
        .reduce((sum, payment) => sum + Number(payment.amount), 0),
    };
  }
}
