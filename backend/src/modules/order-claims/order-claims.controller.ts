import {
  Controller,
  Post,
  Get,
  Body,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { OrderClaimsService } from './order-claims.service';
import { SubmitOrderClaimDto } from './dto/submit-order-claim.dto';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { Roles } from '@modules/auth/decorators/roles.decorator';
import { RolesGuard } from '@modules/auth/guards/roles.guard';

@Controller('order-claims')
export class OrderClaimsController {
  constructor(private readonly claimsService: OrderClaimsService) {}

  /**
   * User nhập mã đơn hàng
   */
  @Post()
  @UseGuards(JwtAuthGuard)
  async submitClaim(
    @Req() req: { user: { userId: number } },
    @Body() dto: SubmitOrderClaimDto,
  ) {
    const result = await this.claimsService.submitClaim(
      req.user.userId,
      dto.orderSn,
      dto.source || 'facebook',
      dto.platform || 'shopee',
    );
    return result;
  }

  /**
   * Lịch sử đơn claim của user
   */
  @Get('my-claims')
  @UseGuards(JwtAuthGuard)
  async getMyClaims(
    @Req() req: { user: { userId: number } },
    @Query('page') page?: string,
  ) {
    return this.claimsService.getUserClaims(req.user.userId, Number(page) || 1);
  }

  /**
   * Admin: trigger verify thủ công
   */
  @Post('admin/process-verifications')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  async processVerifications() {
    return this.claimsService.processVerifications();
  }
}
