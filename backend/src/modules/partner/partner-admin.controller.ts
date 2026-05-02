import {
  Controller,
  Get,
  Put,
  Body,
  Param,
  Query,
  UseGuards,
  ParseIntPipe,
  Logger,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@modules/auth/guards/roles.guard';
import { Roles } from '@modules/auth/decorators/roles.decorator';
import { PartnerProfile } from './entities/partner-profile.entity';
import { PartnerService } from './partner.service';
import { ApiResponseDto } from '@common/dto/api-response.dto';

/**
 * Partner Admin Controller
 * Admin-only endpoints for managing partners
 */
@ApiTags('Admin - Partners')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('super_admin')
@Controller('admin/partners')
export class PartnerAdminController {
  private readonly logger = new Logger(PartnerAdminController.name);

  constructor(
    private readonly partnerService: PartnerService,
    @InjectRepository(PartnerProfile)
    private readonly partnerProfileRepository: Repository<PartnerProfile>,
  ) {}

  /**
   * List all partners
   * GET /admin/partners
   */
  @Get()
  @ApiOperation({ summary: 'Danh sách tất cả đối tác' })
  async listPartners(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 20,
    @Query('search') search?: string,
    @Query('tier') tier?: string,
    @Query('status') status?: string,
  ) {
    const safeLimit = Math.min(limit, 100);

    const queryBuilder = this.partnerProfileRepository
      .createQueryBuilder('partner')
      .leftJoinAndSelect('partner.user', 'user')
      .orderBy('partner.createdAt', 'DESC')
      .skip((page - 1) * safeLimit)
      .take(safeLimit);

    if (search) {
      queryBuilder.andWhere(
        '(LOWER(partner.nickname) LIKE LOWER(:search) OR LOWER(partner.displayName) LIKE LOWER(:search) OR LOWER(user.email) LIKE LOWER(:search) OR LOWER(user.fullName) LIKE LOWER(:search))',
        { search: `%${search}%` },
      );
    }

    if (tier) {
      queryBuilder.andWhere('partner.tier = :tier', { tier });
    }

    if (status) {
      queryBuilder.andWhere('partner.status = :status', { status });
    }

    const [partners, total] = await queryBuilder.getManyAndCount();

    return ApiResponseDto.success({
      partners: partners.map((p) => ({
        partnerId: p.partnerId,
        userId: p.userId,
        nickname: p.nickname,
        displayName: p.displayName,
        status: p.status,
        tier: p.tier,
        email: p.user?.email,
        fullName: p.user?.fullName,
        subscriptionExpiresAt: p.subscriptionExpiresAt,
        createdAt: p.createdAt,
      })),
      total,
      page,
      limit: safeLimit,
      totalPages: Math.ceil(total / safeLimit),
    });
  }

  /**
   * Aggregate partner stats
   * GET /admin/partners/stats
   */
  @Get('stats')
  @ApiOperation({ summary: 'Thống kê tổng quan đối tác' })
  async getStats() {
    const totalPartners = await this.partnerProfileRepository.count();
    const totalPro = await this.partnerProfileRepository.count({
      where: { tier: 'pro' },
    });
    const totalUltra = await this.partnerProfileRepository.count({
      where: { tier: 'ultra' },
    });

    const revenueResult = await this.partnerProfileRepository
      .createQueryBuilder('partner')
      .leftJoin(
        'partner_subscriptions',
        'sub',
        'sub.partner_id = partner.partner_id',
      )
      .select('COALESCE(SUM(sub.amount), 0)', 'totalRevenue')
      .getRawOne();

    return ApiResponseDto.success({
      totalPartners,
      totalPro,
      totalUltra,
      totalFree: totalPartners - totalPro - totalUltra,
      totalRevenue: Number(revenueResult?.totalRevenue || 0),
    });
  }

  /**
   * Get partner detail with analytics
   * GET /admin/partners/:partnerId
   */
  @Get(':partnerId')
  @ApiOperation({ summary: 'Chi tiết đối tác' })
  async getPartnerDetail(@Param('partnerId', ParseIntPipe) partnerId: number) {
    const partner = await this.partnerProfileRepository.findOne({
      where: { partnerId },
      relations: ['user'],
    });

    if (!partner) {
      return ApiResponseDto.error('Đối tác không tồn tại');
    }

    return ApiResponseDto.success({
      partnerId: partner.partnerId,
      userId: partner.userId,
      nickname: partner.nickname,
      displayName: partner.displayName,
      description: partner.description,
      status: partner.status,
      tier: partner.tier,
      email: partner.user?.email,
      fullName: partner.user?.fullName,
      subscriptionStartsAt: partner.subscriptionStartsAt,
      subscriptionExpiresAt: partner.subscriptionExpiresAt,
      autoRenew: partner.autoRenew,
      apiKeyPrefix: partner.apiKeyPrefix,
      apiKeyCreatedAt: partner.apiKeyCreatedAt,
      apiKeyLastUsed: partner.apiKeyLastUsed,
      themeConfig: partner.themeConfig,
      logoUrl: partner.logoUrl,
      createdAt: partner.createdAt,
      updatedAt: partner.updatedAt,
    });
  }

  /**
   * Update partner status
   * PUT /admin/partners/:partnerId/status
   */
  @Put(':partnerId/status')
  @ApiOperation({ summary: 'Cập nhật trạng thái đối tác' })
  async updateStatus(
    @Param('partnerId', ParseIntPipe) partnerId: number,
    @Body() body: { status: 'active' | 'suspended' },
  ) {
    const partner = await this.partnerProfileRepository.findOne({
      where: { partnerId },
    });

    if (!partner) {
      return ApiResponseDto.error('Đối tác không tồn tại');
    }

    const validStatuses = ['active', 'suspended'];
    if (!validStatuses.includes(body.status)) {
      return ApiResponseDto.error('Trạng thái không hợp lệ');
    }

    await this.partnerProfileRepository.update(partnerId, {
      status: body.status,
    });

    this.logger.log(
      `Admin updated partner ${partnerId} status to ${body.status}`,
    );

    return ApiResponseDto.success(
      null,
      `Trạng thái đã cập nhật thành ${body.status}`,
    );
  }

  /**
   * Admin override partner tier
   * PUT /admin/partners/:partnerId/tier
   */
  @Put(':partnerId/tier')
  @ApiOperation({ summary: 'Admin gán gói cho đối tác (comp/manual)' })
  async updateTier(
    @Param('partnerId', ParseIntPipe) partnerId: number,
    @Body() body: { tier: 'free' | 'pro' | 'ultra' },
  ) {
    const partner = await this.partnerProfileRepository.findOne({
      where: { partnerId },
    });

    if (!partner) {
      return ApiResponseDto.error('Đối tác không tồn tại');
    }

    const validTiers = ['free', 'pro', 'ultra'];
    if (!validTiers.includes(body.tier)) {
      return ApiResponseDto.error('Gói không hợp lệ');
    }

    const updateData: Partial<PartnerProfile> = { tier: body.tier };

    // If upgrading to paid tier, set subscription dates
    if (body.tier !== 'free') {
      const now = new Date();
      const expiresAt = new Date(now);
      expiresAt.setDate(expiresAt.getDate() + 30);
      updateData.subscriptionStartsAt = now;
      updateData.subscriptionExpiresAt = expiresAt;
    } else {
      updateData.subscriptionStartsAt = null;
      updateData.subscriptionExpiresAt = null;
    }

    await this.partnerProfileRepository.update(partnerId, updateData);

    this.logger.log(`Admin overrode partner ${partnerId} tier to ${body.tier}`);

    return ApiResponseDto.success(null, `Gói đã cập nhật thành ${body.tier}`);
  }
}
