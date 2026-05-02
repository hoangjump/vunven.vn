import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  ParseIntPipe,
  Req,
} from '@nestjs/common';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@modules/auth/guards/roles.guard';
import { Roles } from '@modules/auth/decorators/roles.decorator';
import { CouponsService } from './coupons.service';
import {
  CreateCouponDto,
  UpdateCouponDto,
  ClaimCouponDto,
  UseCouponDto,
  CouponQueryDto,
} from './dto/coupon.dto';

@Controller('platform-coupons')
export class CouponsController {
  constructor(private readonly service: CouponsService) {}

  // ══════════════════════════════════════════════════════════
  // PUBLIC ENDPOINTS
  // ══════════════════════════════════════════════════════════

  /**
   * GET /platform-coupons — Public coupon listing
   */
  @Get()
  async getPublicList(@Query() query: CouponQueryDto) {
    const result = await this.service.getPublicList(query);
    return { success: true, data: result.data, total: result.total };
  }

  /**
   * GET /platform-coupons/featured — Featured coupons
   */
  @Get('featured')
  async getFeatured() {
    const data = await this.service.getFeatured();
    return { success: true, data };
  }

  /**
   * GET /platform-coupons/code/:code — Lookup coupon by code
   */
  @Get('code/:code')
  async getByCode(@Param('code') code: string) {
    const coupon = await this.service.getByCode(code);
    if (!coupon) {
      return { success: false, message: 'Mã coupon không tồn tại' };
    }
    return { success: true, data: coupon };
  }

  // ══════════════════════════════════════════════════════════
  // USER ENDPOINTS (authenticated)
  // ══════════════════════════════════════════════════════════

  /**
   * POST /platform-coupons/claim — Claim/save a coupon by code
   */
  @Post('claim')
  @UseGuards(JwtAuthGuard)
  async claimCoupon(@Req() req: any, @Body() dto: ClaimCouponDto) {
    const claim = await this.service.claimCoupon(req.user.userId, dto.code);
    return { success: true, data: claim, message: 'Đã lưu coupon' };
  }

  /**
   * GET /platform-coupons/my — Get my saved coupons
   */
  @Get('my')
  @UseGuards(JwtAuthGuard)
  async getMyCoupons(@Req() req: any, @Query('status') status?: string) {
    const claims = await this.service.getUserCoupons(req.user.userId, status);
    return { success: true, data: claims };
  }

  /**
   * PUT /platform-coupons/use/:claimId — Mark coupon as used
   */
  @Put('use/:claimId')
  @UseGuards(JwtAuthGuard)
  async useCoupon(
    @Req() req: any,
    @Param('claimId', ParseIntPipe) claimId: number,
    @Body() dto: UseCouponDto,
  ) {
    await this.service.useCoupon(req.user.userId, claimId, dto);
    return { success: true, message: 'Đã sử dụng coupon' };
  }

  /**
   * DELETE /platform-coupons/claim/:claimId — Remove saved coupon
   */
  @Delete('claim/:claimId')
  @UseGuards(JwtAuthGuard)
  async removeClaim(
    @Req() req: any,
    @Param('claimId', ParseIntPipe) claimId: number,
  ) {
    await this.service.removeClaim(req.user.userId, claimId);
    return { success: true, message: 'Đã xoá coupon đã lưu' };
  }

  // ══════════════════════════════════════════════════════════
  // ADMIN ENDPOINTS
  // ══════════════════════════════════════════════════════════

  /**
   * GET /platform-coupons/admin/list — Admin coupon listing
   */
  @Get('admin/list')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  async getAdminList(@Query() query: CouponQueryDto) {
    const result = await this.service.getAdminList(query);
    return { success: true, data: result.data, total: result.total };
  }

  /**
   * GET /platform-coupons/admin/stats — Coupon stats
   */
  @Get('admin/stats')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  async getStats() {
    const stats = await this.service.getStats();
    return { success: true, data: stats };
  }

  /**
   * GET /platform-coupons/admin/:id — Get coupon detail
   */
  @Get('admin/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  async getAdminDetail(@Param('id', ParseIntPipe) id: number) {
    const coupon = await this.service.getById(id);
    return { success: true, data: coupon };
  }

  /**
   * POST /platform-coupons/admin — Create coupon
   */
  @Post('admin')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  async create(@Req() req: any, @Body() dto: CreateCouponDto) {
    const coupon = await this.service.create(dto, req.user.userId);
    return { success: true, data: coupon, message: 'Đã tạo coupon' };
  }

  /**
   * PUT /platform-coupons/admin/:id — Update coupon
   */
  @Put('admin/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCouponDto,
  ) {
    const coupon = await this.service.update(id, dto);
    return { success: true, data: coupon, message: 'Đã cập nhật coupon' };
  }

  /**
   * DELETE /platform-coupons/admin/:id — Delete coupon
   */
  @Delete('admin/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  async delete(@Param('id', ParseIntPipe) id: number) {
    await this.service.delete(id);
    return { success: true, message: 'Đã xoá coupon' };
  }
}
