import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';
import { PartnerLicenseService } from './partner-license.service';
import {
  ActivateLicenseDto,
  DeactivateLicenseDto,
  VerifyLicenseQueryDto,
} from './dto/activate-license.dto';
import { LogExtensionUsageDto } from './dto/log-extension-usage.dto';

@ApiTags('Partner Extension')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('partner/extension')
export class PartnerExtensionController {
  constructor(private readonly licenseService: PartnerLicenseService) {}

  @Get('plans')
  @ApiOperation({ summary: 'List available extension plans' })
  async getPlans() {
    const plans = await this.licenseService.getPlans();
    return { success: true, data: plans };
  }

  @Get('verify')
  @ApiOperation({ summary: 'Verify current license' })
  async verify(
    @CurrentUser() user: User,
    @Query() query: VerifyLicenseQueryDto,
  ) {
    const result = await this.licenseService.verify(
      user.userId,
      query.deviceId,
    );
    return { success: true, data: result };
  }

  @Post('activate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Activate a license key' })
  async activate(@CurrentUser() user: User, @Body() dto: ActivateLicenseDto) {
    const result = await this.licenseService.activate(
      user.userId,
      dto.licenseKey,
      dto.deviceId,
    );
    return { success: true, data: result, message: 'Kích hoạt thành công' };
  }

  @Post('deactivate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Deactivate license on device' })
  async deactivate(
    @CurrentUser() user: User,
    @Body() dto: DeactivateLicenseDto,
  ) {
    const result = await this.licenseService.deactivate(
      user.userId,
      dto.deviceId,
    );
    return { success: true, data: result };
  }

  @Post('usage/log')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Log extension usage' })
  async logUsage(
    @CurrentUser() user: User,
    @Body() dto: LogExtensionUsageDto,
    @Request() req: { ip?: string },
  ) {
    // Check limit (including maxKeywords + maxSPPerKW for search)
    const limitCheck = await this.licenseService.checkLimit(
      user.userId,
      dto.action,
      {
        keywords: dto.keywords,
        maxSP: dto.maxSP,
      },
    );
    if (!limitCheck.allowed) {
      return { success: false, message: limitCheck.message, data: limitCheck };
    }

    await this.licenseService.logUsage(
      user.userId,
      dto.action,
      dto.keyword,
      dto.itemsCount,
      req.ip,
    );

    return {
      success: true,
      data: {
        allowed: true,
        remaining: limitCheck.remaining,
        used: limitCheck.used + 1,
        limit: limitCheck.limit,
      },
    };
  }

  @Get('usage/today')
  @ApiOperation({ summary: 'Get today usage counts' })
  async getUsageToday(@CurrentUser() user: User) {
    const usage = await this.licenseService.getUsageToday(user.userId);
    return { success: true, data: usage };
  }
}
