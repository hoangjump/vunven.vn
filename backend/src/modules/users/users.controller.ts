import {
  Controller,
  Get,
  Put,
  Patch,
  Post,
  Delete,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { UsersService } from './users.service';
import { UpdateUserDto } from './dto/update-user.dto';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { CurrentUser } from '@modules/auth/decorators/current-user.decorator';
import { User } from './entities/user.entity';
import { ApiResponseDto } from '@common/dto';
import { ModerationService } from '@modules/moderation/moderation.service';

/**
 * Users Controller
 * Handles user profile and balance endpoints
 */
@ApiTags('users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('users')
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly moderationService: ModerationService,
  ) {}

  /**
   * Get current user profile
   */
  @Get('me')
  @ApiOperation({ summary: 'Get current user profile' })
  @ApiResponse({ status: 200, description: 'User profile' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getProfile(
    @CurrentUser() user: User,
  ): Promise<ApiResponseDto<Partial<User>>> {
    // H13: Exclude sensitive fields from profile response
    const {
      passwordHash,
      bankAccountNumber,
      bankAccountName,
      bankName,
      ...safeUser
    } = user as any;
    return ApiResponseDto.success(safeUser);
  }

  /**
   * Update current user profile (PUT)
   */
  @Put('me')
  @ApiOperation({ summary: 'Update current user profile' })
  @ApiResponse({ status: 200, description: 'Profile updated' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async updateProfile(
    @CurrentUser() user: User,
    @Body() updateDto: UpdateUserDto,
  ): Promise<ApiResponseDto<User>> {
    const updated = await this.usersService.updateProfile(
      user.userId,
      updateDto,
    );
    return ApiResponseDto.success(updated, 'Profile updated successfully');
  }

  /**
   * Update current user profile (PATCH - alias for PUT)
   */
  @Patch('me')
  @ApiOperation({ summary: 'Partial update current user profile' })
  @ApiResponse({ status: 200, description: 'Profile updated' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async patchProfile(
    @CurrentUser() user: User,
    @Body() updateDto: UpdateUserDto,
  ): Promise<ApiResponseDto<User>> {
    const updated = await this.usersService.updateProfile(
      user.userId,
      updateDto,
    );
    return ApiResponseDto.success(updated, 'Profile updated successfully');
  }

  @Delete('me')
  @ApiOperation({ summary: 'Request current account deletion' })
  @ApiResponse({ status: 200, description: 'Account deletion scheduled' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async deleteMe(@CurrentUser() user: User): Promise<
    ApiResponseDto<{
      status: 'scheduled';
      scheduledDeletionAt: string;
    }>
  > {
    const result = await this.usersService.requestAccountDeletion(user.userId);
    return ApiResponseDto.success(
      result,
      'Tài khoản đã được gửi yêu cầu xóa',
    );
  }

  @Get('blocked')
  @ApiOperation({ summary: 'List blocked users' })
  @ApiResponse({ status: 200, description: 'Blocked users' })
  async getBlockedUsers(@CurrentUser() user: User): Promise<ApiResponseDto> {
    const users = await this.moderationService.listBlockedUsers(user.userId);
    return ApiResponseDto.success(users);
  }

  @Post(':userId/block')
  @ApiOperation({ summary: 'Block a user' })
  @ApiResponse({ status: 200, description: 'User blocked' })
  async blockUser(
    @CurrentUser() user: User,
    @Param('userId', ParseIntPipe) userId: number,
  ): Promise<ApiResponseDto<null>> {
    await this.moderationService.blockUser(user.userId, userId);
    return ApiResponseDto.success(null, 'Đã chặn người dùng');
  }

  @Delete(':userId/block')
  @ApiOperation({ summary: 'Unblock a user' })
  @ApiResponse({ status: 200, description: 'User unblocked' })
  async unblockUser(
    @CurrentUser() user: User,
    @Param('userId', ParseIntPipe) userId: number,
  ): Promise<ApiResponseDto<null>> {
    await this.moderationService.unblockUser(user.userId, userId);
    return ApiResponseDto.success(null, 'Đã bỏ chặn người dùng');
  }

  /**
   * Get current user balance
   */
  @Get('balance')
  @ApiOperation({ summary: 'Get current user balance' })
  @ApiResponse({ status: 200, description: 'User balance' })
  async getBalance(
    @CurrentUser() user: User,
  ): Promise<ApiResponseDto<{ balance: number }>> {
    const balance = await this.usersService.getBalance(user.userId);
    return ApiResponseDto.success({ balance });
  }

  /**
   * Get user's referrals
   */
  @Get('referrals')
  @ApiOperation({ summary: 'Get user referrals' })
  @ApiResponse({ status: 200, description: 'List of referrals' })
  async getReferrals(
    @CurrentUser() user: User,
  ): Promise<ApiResponseDto<unknown[]>> {
    const referrals = await this.usersService.getReferrals(user.userId);
    // H12: Strip sensitive data - only return safe fields
    const safeReferrals = referrals.map((r) => ({
      userId: r.userId,
      fullName: r.fullName,
      avatar: r.avatar,
      createdAt: r.createdAt,
      rankCode: r.rankCode,
    }));
    return ApiResponseDto.success(safeReferrals);
  }

  /**
   * Get current user rank info
   */
  @Get('rank')
  @ApiOperation({ summary: 'Get current user rank info' })
  @ApiResponse({ status: 200, description: 'User rank information' })
  async getRankInfo(@CurrentUser() user: User): Promise<ApiResponseDto<any>> {
    const rankInfo = await this.usersService.getUserRankInfo(user.userId);
    return ApiResponseDto.success(rankInfo);
  }

  /**
   * Get all available ranks
   */
  @Get('ranks')
  @ApiOperation({ summary: 'Get all available ranks' })
  @ApiResponse({ status: 200, description: 'List of all ranks' })
  async getAllRanks(): Promise<ApiResponseDto<any>> {
    const ranks = await this.usersService.getAllRanks();
    return ApiResponseDto.success(ranks);
  }

  // ==================== API TOKEN ENDPOINTS ====================

  /**
   * Get current API token (for iPhone Shortcuts)
   */
  @Get('api-token')
  @ApiOperation({ summary: 'Get API token for external integrations' })
  @ApiResponse({ status: 200, description: 'API token info' })
  async getApiToken(@CurrentUser() user: User): Promise<
    ApiResponseDto<{
      hasToken: boolean;
      token: string | null;
      maskedToken: string | null;
    }>
  > {
    const result = await this.usersService.getApiToken(user.userId);
    return ApiResponseDto.success(result);
  }

  /**
   * Generate new API token
   */
  @Post('api-token')
  @ApiOperation({ summary: 'Generate new API token (replaces existing)' })
  @ApiResponse({ status: 200, description: 'New API token generated' })
  async generateApiToken(
    @CurrentUser() user: User,
  ): Promise<ApiResponseDto<{ token: string }>> {
    const token = await this.usersService.generateApiToken(user.userId);
    return ApiResponseDto.success(
      { token },
      'API token generated successfully. Please save it, it will only be shown once.',
    );
  }

  /**
   * Revoke API token
   */
  @Delete('api-token')
  @ApiOperation({ summary: 'Revoke API token' })
  @ApiResponse({ status: 200, description: 'API token revoked' })
  async revokeApiToken(
    @CurrentUser() user: User,
  ): Promise<ApiResponseDto<null>> {
    await this.usersService.revokeApiToken(user.userId);
    return ApiResponseDto.success(null, 'API token revoked successfully');
  }
}
