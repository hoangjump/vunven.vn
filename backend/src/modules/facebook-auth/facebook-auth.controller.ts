import {
  Controller,
  Get,
  Post,
  Query,
  Body,
  Req,
  Res,
  UseGuards,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { Response, Request } from 'express';
import { FacebookAuthService } from './facebook-auth.service';
import { FacebookCallbackDto, LinkFacebookDto } from './dto';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { ApiResponseDto } from '@common/dto';

/**
 * Facebook Auth Controller
 * Handles Facebook OAuth authentication endpoints
 */
@ApiTags('facebook-auth')
@Controller('facebook-auth')
export class FacebookAuthController {
  constructor(private readonly facebookAuthService: FacebookAuthService) {}

  /**
   * GET /facebook-auth/login
   * Redirect to Facebook OAuth login page
   */
  @Get('login')
  @ApiOperation({ summary: 'Redirect to Facebook login' })
  @ApiResponse({ status: 302, description: 'Redirects to Facebook OAuth' })
  async login(
    @Res() res: Response,
    @Query('redirect_uri') redirectUri?: string,
  ) {
    const loginUrl = this.facebookAuthService.getLoginUrl(redirectUri);
    res.redirect(loginUrl);
  }

  /**
   * GET /facebook-auth/callback
   * Handle Facebook OAuth callback
   */
  @Get('callback')
  @ApiOperation({ summary: 'Facebook OAuth callback' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Login successful' })
  async callback(
    @Query() query: FacebookCallbackDto,
    @Query('redirect_uri') redirectUri?: string,
    @Res() res?: Response,
  ) {
    try {
      const result = await this.facebookAuthService.handleCallback(
        query.code,
        redirectUri,
      );

      // If response object provided, redirect to frontend with user info
      // Frontend will handle the actual login via /auth/google-like flow
      if (res) {
        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3001';
        res.redirect(
          `${frontendUrl}/login/facebook-callback?userId=${result.user.userId}&isNewUser=${result.isNewUser}`,
        );
        return;
      }

      return ApiResponseDto.success(result, 'Facebook login successful');
    } catch (error) {
      if (res) {
        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3001';
        res.redirect(`${frontendUrl}/login?error=facebook_auth_failed`);
        return;
      }
      throw error;
    }
  }

  /**
   * POST /facebook-auth/link
   * Link Facebook to existing account (requires auth)
   */
  @Post('link')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Link Facebook to existing account' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Facebook linked successfully',
  })
  async linkFacebook(@Req() req: Request, @Body() dto: LinkFacebookDto) {
    const userId = (req as any).user.userId;
    const result = await this.facebookAuthService.linkToUser(
      userId,
      dto.accessToken,
    );
    return ApiResponseDto.success(result, 'Facebook linked successfully');
  }

  /**
   * POST /facebook-auth/unlink
   * Unlink Facebook from account (requires auth)
   */
  @Post('unlink')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Unlink Facebook from account' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Facebook unlinked successfully',
  })
  async unlinkFacebook(@Req() req: Request) {
    const userId = (req as any).user.userId;
    await this.facebookAuthService.unlinkFromUser(userId);
    return ApiResponseDto.success(null, 'Facebook unlinked successfully');
  }
}
