import {
  Controller,
  Get,
  Query,
  Param,
  UseGuards,
  ParseIntPipe,
  DefaultValuePipe,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RolesGuard } from './guards/roles.guard';
import { Roles } from './decorators/roles.decorator';
import { CurrentUser } from './decorators/current-user.decorator';
import { LoginHistoryService } from './login-history.service';

@ApiTags('Login History')
@Controller('auth/login-history')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class LoginHistoryController {
  constructor(private readonly loginHistoryService: LoginHistoryService) {}

  /**
   * Get current user's login history
   */
  @Get()
  @ApiOperation({ summary: 'Get login history for current user' })
  async getMyLoginHistory(
    @CurrentUser() user: { userId: number },
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
  ) {
    const safeLimit = Math.min(limit, 50);
    const result = await this.loginHistoryService.getUserHistory(
      user.userId,
      safeLimit,
      page,
    );

    return {
      success: true,
      data: result.data,
      total: result.total,
      page,
      totalPages: Math.ceil(result.total / safeLimit),
    };
  }

  /**
   * [Admin] Get login history for any user
   * GET /api/v1/auth/login-history/admin/user/:userId
   */
  @Get('admin/user/:userId')
  @UseGuards(RolesGuard)
  @Roles('super_admin', 'support')
  @ApiOperation({ summary: '[Admin] Get login history for a specific user' })
  async getAdminUserHistory(
    @Param('userId', ParseIntPipe) userId: number,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(50), ParseIntPipe) limit: number,
    @Query('status') status?: string,
  ) {
    const safeLimit = Math.min(limit, 100);
    const result = await this.loginHistoryService.getAdminHistory(
      { userId, status: status as any },
      safeLimit,
      page,
    );
    return {
      success: true,
      data: result.data,
      total: result.total,
      page,
      totalPages: Math.ceil(result.total / safeLimit),
    };
  }
}
