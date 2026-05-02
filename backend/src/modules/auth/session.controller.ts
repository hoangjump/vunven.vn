import {
  Controller,
  Get,
  Delete,
  Post,
  Param,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
  ParseIntPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtService } from '@nestjs/jwt';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { CurrentUser } from './decorators/current-user.decorator';
import { User } from '@modules/users/entities/user.entity';
import { SessionService } from './session.service';
import { ApiResponseDto } from '@common/dto';

/**
 * Session Controller
 * Device management and remote logout endpoints
 */
@ApiTags('auth')
@Controller('auth/sessions')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class SessionController {
  constructor(
    private readonly sessionService: SessionService,
    private readonly jwtService: JwtService,
  ) {}

  /**
   * List all active sessions for the current user
   * GET /api/v1/auth/sessions
   */
  @Get()
  @ApiOperation({ summary: 'List active sessions (device management)' })
  async getActiveSessions(@CurrentUser() user: User) {
    const sessions = await this.sessionService.getActiveSessions(user.userId);
    return ApiResponseDto.success(sessions, 'Active sessions retrieved');
  }

  /**
   * Revoke a specific session by ID (remote logout)
   * DELETE /api/v1/auth/sessions/:id
   */
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Revoke a specific session (remote logout)' })
  async revokeSession(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) sessionId: number,
  ) {
    const revoked = await this.sessionService.revokeSession(
      sessionId,
      user.userId,
    );
    if (!revoked) {
      return ApiResponseDto.success(
        null,
        'Session not found or already revoked',
      );
    }
    return ApiResponseDto.success(null, 'Session revoked successfully');
  }

  /**
   * Revoke all other sessions except the current one
   * POST /api/v1/auth/sessions/revoke-others
   * Body: { refreshToken: "..." } to identify current session
   */
  @Post('revoke-others')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Revoke all other sessions (log out everywhere else)',
  })
  async revokeAllOtherSessions(
    @CurrentUser() user: User,
    @Body() body: { refreshToken?: string },
  ) {
    let currentJti = '';

    // Decode refresh token to find current session's JTI
    if (body.refreshToken) {
      try {
        const decoded = this.jwtService.decode(body.refreshToken) as {
          jti?: string;
        };
        currentJti = decoded?.jti || '';
      } catch {
        // Ignore decode errors
      }
    }

    const count = await this.sessionService.revokeAllOtherSessions(
      user.userId,
      currentJti,
    );
    return ApiResponseDto.success(
      { revokedCount: count },
      `Đã đăng xuất ${count} phiên khác`,
    );
  }
}
