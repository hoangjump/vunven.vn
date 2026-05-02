import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { ApiResponseDto } from '@common/dto';

/**
 * Public Users Controller — no auth required
 */
@ApiTags('users')
@Controller('users')
export class PublicUsersController {
  constructor(private readonly usersService: UsersService) {}

  /**
   * Get leaderboard — top users by cashback earned (public)
   */
  @Get('leaderboard')
  @ApiOperation({ summary: 'Get top users leaderboard (public)' })
  async getLeaderboard(
    @Query('limit') limit?: string,
  ): Promise<ApiResponseDto<unknown>> {
    const users = await this.usersService.getLeaderboard(Number(limit) || 10);
    return ApiResponseDto.success(users);
  }
}
