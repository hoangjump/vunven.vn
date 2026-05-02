import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { MfaService } from './mfa.service';
import { ApiResponseDto } from '@common/dto/api-response.dto';

// DTOs
import {
  SetupMfaDto,
  VerifyMfaDto,
  EnableMfaDto,
  DisableMfaDto,
  ValidateMfaDto,
  RegenerateBackupCodesDto,
} from './dto/mfa.dto';

/**
 * MFA Controller
 * Multi-factor authentication endpoints
 */
@ApiTags('MFA')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('mfa')
export class MfaController {
  constructor(private readonly mfaService: MfaService) {}

  /**
   * Get MFA status
   */
  @Get('status')
  @ApiOperation({ summary: 'Get MFA status for current user' })
  async getStatus(@Request() req: any) {
    const status = await this.mfaService.getMfaStatus(req.user.userId);
    return ApiResponseDto.success(status);
  }

  /**
   * Setup TOTP - Generate secret and QR code
   */
  @Post('setup/totp')
  @ApiOperation({ summary: 'Setup TOTP (Google Authenticator)' })
  async setupTOTP(@Request() req: any) {
    const result = await this.mfaService.setupTOTP(req.user.userId);
    return ApiResponseDto.success(result);
  }

  /**
   * Verify TOTP code during setup
   */
  @Post('verify/totp')
  @ApiOperation({ summary: 'Verify TOTP code' })
  async verifyTOTP(@Request() req: any, @Body() dto: VerifyMfaDto) {
    const isValid = await this.mfaService.verifyTOTP(req.user.userId, dto);
    return ApiResponseDto.success(
      { isValid },
      isValid ? 'Code verified successfully' : 'Invalid code',
    );
  }

  /**
   * Enable MFA after verification
   */
  @Post('enable')
  @ApiOperation({ summary: 'Enable MFA' })
  async enableMFA(@Request() req: any, @Body() dto: EnableMfaDto) {
    const settings = await this.mfaService.enableMFA(req.user.userId, dto);
    return ApiResponseDto.success(settings, 'MFA enabled successfully');
  }

  /**
   * Disable MFA
   */
  @Delete('disable')
  @ApiOperation({ summary: 'Disable MFA' })
  async disableMFA(@Request() req: any, @Body() dto: DisableMfaDto) {
    await this.mfaService.disableMFA(req.user.userId, dto);
    return ApiResponseDto.success(null, 'MFA disabled successfully');
  }

  /**
   * Validate MFA code (used during login)
   */
  @Post('validate')
  @ApiOperation({ summary: 'Validate MFA code' })
  async validateMFA(@Body() dto: ValidateMfaDto) {
    const isValid = await this.mfaService.validateMFA(dto);
    return ApiResponseDto.success({ isValid });
  }

  /**
   * Regenerate backup codes
   */
  @Post('backup-codes/regenerate')
  @ApiOperation({ summary: 'Regenerate backup codes' })
  async regenerateBackupCodes(
    @Request() req: any,
    @Body() dto: RegenerateBackupCodesDto,
  ) {
    const codes = await this.mfaService.regenerateBackupCodes(
      req.user.userId,
      dto,
    );
    return ApiResponseDto.success(
      { codes },
      'Backup codes regenerated. Save them safely!',
    );
  }
}
