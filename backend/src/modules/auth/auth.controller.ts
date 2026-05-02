import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  Query,
  Req,
  UseGuards,
  Get,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiQuery,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { Request } from 'express';
import { AuthService } from './auth.service';
import { TurnstileService } from './turnstile.service';
import {
  RegisterDto,
  LoginDto,
  AuthResponseDto,
  RefreshTokenDto,
  GoogleAuthDto,
  FacebookAuthDto,
  CheckEmailDto,
  CheckEmailResponseDto,
  VerifyMergeCodeDto,
  GenerateMergeCodeResponseDto,
  MergeAccountResponseDto,
  UpdateFbEmailDto,
} from './dto';
import { ApiResponseDto } from '@common/dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { CurrentUser } from './decorators/current-user.decorator';
import { User } from '@modules/users/entities/user.entity';

/**
 * Authentication Controller
 * Handles user authentication endpoints
 */
@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly turnstileService: TurnstileService,
  ) {}

  /**
   * Register new user
   */
  @Post('register')
  @ApiOperation({ summary: 'Register new user' })
  @ApiResponse({
    status: 201,
    description: 'User registered successfully',
    type: AuthResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid input' })
  @ApiResponse({ status: 409, description: 'Email already exists' })
  async register(
    @Body() registerDto: RegisterDto,
    @Req() req: Request,
  ): Promise<ApiResponseDto<AuthResponseDto>> {
    // Verify Turnstile CAPTCHA — skip for extension clients (rate-limited by IP)
    const clientIp =
      req.headers['cf-connecting-ip']?.toString() ||
      req.ip ||
      req.headers['x-forwarded-for']?.toString();
    const isExtension = req.headers['x-extension-client'] === 'vunven-partner';
    const isMobile =
      req.headers['x-platform'] === 'ios' ||
      req.headers['x-platform'] === 'android';
    if (!isExtension && !isMobile) {
      await this.turnstileService.verify(
        registerDto.turnstileToken || '',
        clientIp,
      );
    }

    const userAgent = req.headers['user-agent']?.toString();
    const result = await this.authService.register(registerDto, {
      ip: clientIp,
      userAgent,
    });
    return ApiResponseDto.success(result, 'Registration successful');
  }

  /**
   * Login user
   */
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login user' })
  @ApiResponse({
    status: 200,
    description: 'Login successful',
    type: AuthResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Invalid credentials' })
  async login(
    @Body() loginDto: LoginDto,
    @Req() req: Request,
  ): Promise<ApiResponseDto<AuthResponseDto>> {
    // Verify Turnstile CAPTCHA — skip for extension clients (rate-limited by IP)
    const clientIp =
      req.headers['cf-connecting-ip']?.toString() ||
      req.ip ||
      req.headers['x-forwarded-for']?.toString();
    const isExtension = req.headers['x-extension-client'] === 'vunven-partner';
    const isMobile =
      req.headers['x-platform'] === 'ios' ||
      req.headers['x-platform'] === 'android';
    if (!isExtension && !isMobile) {
      await this.turnstileService.verify(
        loginDto.turnstileToken || '',
        clientIp,
      );
    }

    const userAgent = req.headers['user-agent']?.toString();
    const result = await this.authService.login(loginDto, {
      ip: clientIp,
      userAgent,
    });
    return ApiResponseDto.success(result, 'Login successful');
  }

  @Post('reactivate-account')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reactivate an account during deletion grace period' })
  @ApiResponse({ status: 200, description: 'Account reactivated' })
  async reactivateAccount(
    @Body() loginDto: LoginDto,
    @Req() req: Request,
  ): Promise<ApiResponseDto<AuthResponseDto>> {
    const clientIp =
      req.headers['cf-connecting-ip']?.toString() ||
      req.ip ||
      req.headers['x-forwarded-for']?.toString();
    const userAgent = req.headers['user-agent']?.toString();
    const result = await this.authService.reactivateAccount(loginDto, {
      ip: clientIp,
      userAgent,
    });
    return ApiResponseDto.success(result, 'Account reactivated successfully');
  }

  /**
   * Refresh access token
   */
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Refresh access token' })
  @ApiResponse({
    status: 200,
    description: 'Token refreshed successfully',
    type: AuthResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Invalid refresh token' })
  async refresh(
    @Body() refreshTokenDto: RefreshTokenDto,
  ): Promise<ApiResponseDto<AuthResponseDto>> {
    const result = await this.authService.refreshToken(
      refreshTokenDto.refreshToken,
    );
    return ApiResponseDto.success(result, 'Token refreshed successfully');
  }

  /**
   * Logout user — invalidates the refresh token in Redis
   */
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Logout user' })
  @ApiResponse({ status: 200, description: 'Logout successful' })
  async logout(@Body() body: RefreshTokenDto): Promise<ApiResponseDto> {
    // SECURITY (H3): Actually invalidate the refresh token in Redis
    if (body.refreshToken) {
      await this.authService.logout(body.refreshToken);
    }
    return ApiResponseDto.success(null, 'Logout successful');
  }

  /**
   * Google OAuth login/register
   * Verifies Google ID token and creates/logs in user
   */
  @Post('google')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login or register with Google' })
  @ApiQuery({ name: 'ref', required: false, description: 'Referral code' })
  @ApiResponse({
    status: 200,
    description: 'Google authentication successful',
    type: AuthResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Invalid Google token' })
  async googleAuth(
    @Body() googleAuthDto: GoogleAuthDto,
    @Req() req: Request,
    @Query('ref') referralCode?: string,
  ): Promise<ApiResponseDto<AuthResponseDto>> {
    const clientIp =
      req.headers['cf-connecting-ip']?.toString() ||
      req.ip ||
      req.headers['x-forwarded-for']?.toString();
    const userAgent = req.headers['user-agent']?.toString();
    const result = await this.authService.googleAuth(
      googleAuthDto.idToken,
      referralCode,
      { ip: clientIp, userAgent },
    );
    return ApiResponseDto.success(result, 'Google authentication successful');
  }

  /**
   * Apple Sign In login/register
   * Verifies Apple identity token and creates/logs in user
   */
  @Post('apple')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login or register with Apple' })
  @ApiResponse({
    status: 200,
    description: 'Apple authentication successful',
    type: AuthResponseDto,
  })
  async appleAuth(
    @Body()
    body: {
      identityToken: string;
      fullName?: string;
      email?: string;
      referralCode?: string;
    },
    @Req() req: Request,
  ): Promise<ApiResponseDto<AuthResponseDto>> {
    const clientIp =
      req.headers['cf-connecting-ip']?.toString() ||
      req.ip ||
      req.headers['x-forwarded-for']?.toString();
    const userAgent = req.headers['user-agent']?.toString();
    const result = await this.authService.appleAuth(
      body.identityToken,
      body.fullName,
      body.email,
      body.referralCode,
      { ip: clientIp, userAgent },
    );
    return ApiResponseDto.success(result, 'Apple authentication successful');
  }

  /**
   * Facebook OAuth login/register
   * Verifies Facebook access token and creates/logs in user
   */
  @Post('facebook')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login or register with Facebook' })
  @ApiQuery({ name: 'ref', required: false, description: 'Referral code' })
  @ApiResponse({
    status: 200,
    description: 'Facebook authentication successful',
    type: AuthResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Invalid Facebook token' })
  async facebookAuth(
    @Body() facebookAuthDto: FacebookAuthDto,
    @Req() req: Request,
    @Query('ref') referralCode?: string,
  ): Promise<ApiResponseDto<AuthResponseDto>> {
    const clientIp =
      req.headers['cf-connecting-ip']?.toString() ||
      req.ip ||
      req.headers['x-forwarded-for']?.toString();
    const userAgent = req.headers['user-agent']?.toString();
    const result = await this.authService.facebookAuth(
      facebookAuthDto.accessToken,
      referralCode,
      { ip: clientIp, userAgent },
    );
    return ApiResponseDto.success(result, 'Facebook authentication successful');
  }

  /**
   * Check if email exists in the system
   */
  @Post('check-email')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Check if email exists' })
  @ApiResponse({
    status: 200,
    description: 'Email check result',
    type: CheckEmailResponseDto,
  })
  async checkEmail(
    @Body() checkEmailDto: CheckEmailDto,
  ): Promise<ApiResponseDto<CheckEmailResponseDto>> {
    const result = await this.authService.checkEmail(checkEmailDto.email);
    return ApiResponseDto.success(result, 'Email check completed');
  }

  /**
   * Generate a merge code for account linking
   * User must be authenticated
   */
  @Get('merge-code')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Generate merge code for account linking' })
  @ApiResponse({
    status: 200,
    description: 'Merge code generated',
    type: GenerateMergeCodeResponseDto,
  })
  async generateMergeCode(
    @CurrentUser() user: User,
  ): Promise<ApiResponseDto<GenerateMergeCodeResponseDto>> {
    const result = await this.authService.generateMergeCode(user.userId);
    return ApiResponseDto.success(
      result,
      'Merge code generated. Valid for 10 minutes.',
    );
  }

  /**
   * Verify merge code and merge accounts
   * User must be authenticated (FB account to be merged)
   */
  @Post('merge-accounts')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Merge Facebook account with existing account' })
  @ApiResponse({
    status: 200,
    description: 'Accounts merged successfully',
    type: MergeAccountResponseDto,
  })
  async mergeAccounts(
    @CurrentUser() user: User,
    @Body() verifyMergeCodeDto: VerifyMergeCodeDto,
  ): Promise<ApiResponseDto<MergeAccountResponseDto>> {
    const result = await this.authService.verifyAndMergeAccounts(
      user.userId,
      verifyMergeCodeDto.targetUserId,
      verifyMergeCodeDto.code,
    );
    return ApiResponseDto.success(result, result.message);
  }

  /**
   * Update email for Facebook user with auto-generated email
   */
  @Post('update-fb-email')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update email for Facebook user' })
  @ApiResponse({
    status: 200,
    description: 'Email updated successfully',
    type: AuthResponseDto,
  })
  async updateFbEmail(
    @CurrentUser() user: User,
    @Body() updateFbEmailDto: UpdateFbEmailDto,
  ): Promise<ApiResponseDto<AuthResponseDto>> {
    const result = await this.authService.updateFacebookUserEmail(
      user.userId,
      updateFbEmailDto.email,
    );
    return ApiResponseDto.success(result, 'Email updated successfully');
  }
}
