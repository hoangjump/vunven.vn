import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Query,
  Param,
  UseGuards,
  Request,
  ParseIntPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@modules/auth/guards/roles.guard';
import { Roles } from '@modules/auth/decorators/roles.decorator';
import { SecurityService } from './security.service';
import { ApiResponseDto } from '@common/dto/api-response.dto';

// DTOs
import {
  CreateSecurityEventDto,
  GetSecurityEventsDto,
  ResolveSecurityEventDto,
} from './dto/security-event.dto';
import { BlockIpDto, UnblockIpDto } from './dto/block-ip.dto';
import { WhitelistIpDto, RemoveWhitelistIpDto } from './dto/whitelist-ip.dto';
import {
  CreateApprovalRequestDto,
  RespondApprovalDto,
  GetApprovalsDto,
} from './dto/approval.dto';

/**
 * Security Controller
 * Admin endpoints for security management
 */
@ApiTags('Security')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('super_admin')
@Controller('security')
export class SecurityController {
  constructor(private readonly securityService: SecurityService) {}

  // ═══════════════════════════════════════════════════════════
  // Security Events
  // ═══════════════════════════════════════════════════════════

  /**
   * Get security events with filters
   */
  @Get('events')
  @ApiOperation({ summary: 'Get security events' })
  async getEvents(@Query() filters: GetSecurityEventsDto, @Request() req: any) {
    const { events, total } = await this.securityService.getEvents(
      filters,
      req.user.userId,
    );
    return ApiResponseDto.success({
      events,
      total,
      page: filters.page || 1,
      limit: filters.limit || 50,
    });
  }

  /**
   * Resolve a security event
   */
  @Put('events/resolve')
  @ApiOperation({ summary: 'Resolve a security event' })
  async resolveEvent(
    @Body() dto: ResolveSecurityEventDto,
    @Request() req: any,
  ) {
    const event = await this.securityService.resolveEvent(dto, req.user.userId);
    return ApiResponseDto.success(event, 'Security event resolved');
  }

  // ═══════════════════════════════════════════════════════════
  // IP Management
  // ═══════════════════════════════════════════════════════════

  /**
   * Block an IP address
   */
  @Post('ip/block')
  @ApiOperation({ summary: 'Block an IP address' })
  async blockIP(@Body() dto: BlockIpDto, @Request() req: any) {
    const result = await this.securityService.blockIP(dto, req.user.userId);
    return ApiResponseDto.success(result, 'IP blocked successfully');
  }

  /**
   * Unblock an IP address
   */
  @Post('ip/unblock')
  @ApiOperation({ summary: 'Unblock an IP address' })
  async unblockIP(@Body() dto: UnblockIpDto) {
    await this.securityService.unblockIP(dto);
    return ApiResponseDto.success(null, 'IP unblocked successfully');
  }

  /**
   * Get all blocked IPs
   */
  @Get('ip/blocked')
  @ApiOperation({ summary: 'Get all blocked IPs' })
  async getBlockedIPs() {
    const blocked = await this.securityService.getBlockedIPs();
    return ApiResponseDto.success(blocked);
  }

  /**
   * Whitelist an IP address
   */
  @Post('ip/whitelist')
  @ApiOperation({ summary: 'Add IP to whitelist' })
  async whitelistIP(@Body() dto: WhitelistIpDto, @Request() req: any) {
    const result = await this.securityService.whitelistIP(dto, req.user.userId);
    return ApiResponseDto.success(result, 'IP whitelisted successfully');
  }

  /**
   * Remove IP from whitelist
   */
  @Delete('ip/whitelist')
  @ApiOperation({ summary: 'Remove IP from whitelist' })
  async removeFromWhitelist(@Body() dto: RemoveWhitelistIpDto) {
    await this.securityService.removeFromWhitelist(dto);
    return ApiResponseDto.success(null, 'IP removed from whitelist');
  }

  /**
   * Get all whitelisted IPs
   */
  @Get('ip/whitelisted')
  @ApiOperation({ summary: 'Get all whitelisted IPs' })
  async getWhitelistedIPs() {
    const whitelisted = await this.securityService.getWhitelistedIPs();
    return ApiResponseDto.success(whitelisted);
  }

  // ═══════════════════════════════════════════════════════════
  // Approval Workflows
  // ═══════════════════════════════════════════════════════════

  /**
   * Get pending approvals
   */
  @Get('approvals/pending')
  @ApiOperation({ summary: 'Get pending approval requests' })
  async getPendingApprovals(@Query('limit') limit?: number) {
    const approvals = await this.securityService.getPendingApprovals(limit);
    return ApiResponseDto.success(approvals);
  }

  /**
   * Respond to an approval request
   */
  @Put('approvals/:id/respond')
  @ApiOperation({ summary: 'Approve or reject an approval request' })
  async respondToApproval(
    @Body() dto: RespondApprovalDto,
    @Param('id') id: string,
    @Request() req: any,
  ) {
    const approval = await this.securityService.respondToApproval(
      parseInt(id),
      dto,
      req.user.userId,
    );
    return ApiResponseDto.success(approval, `Approval request ${dto.status}`);
  }

  /**
   * Get my approval requests
   */
  @Get('approvals/my')
  @ApiOperation({ summary: 'Get my approval requests' })
  async getMyApprovals(@Query() filters: GetApprovalsDto, @Request() req: any) {
    const approvals = await this.securityService.getMyApprovals(
      req.user.userId,
      filters,
    );
    return ApiResponseDto.success(approvals);
  }

  // ═══════════════════════════════════════════════════════════
  // Security Metrics & Dashboard
  // ═══════════════════════════════════════════════════════════

  /**
   * Get security metrics for dashboard
   */
  @Get('metrics')
  @ApiOperation({ summary: 'Get security metrics' })
  async getMetrics() {
    const metrics = await this.securityService.getMetrics();
    return ApiResponseDto.success(metrics);
  }

  /**
   * Get threat feed
   */
  @Get('threats')
  @ApiOperation({ summary: 'Get recent threat feed' })
  async getThreatFeed(@Query('limit') limit?: number) {
    const threats = await this.securityService.getThreatFeed(limit);
    return ApiResponseDto.success(threats);
  }

  // ═══════════════════════════════════════════════════════════
  // Manual Event Creation
  // ═══════════════════════════════════════════════════════════

  /**
   * Manually create a security event
   */
  @Post('events/create')
  @ApiOperation({ summary: 'Manually create a security event' })
  async createEvent(@Body() dto: CreateSecurityEventDto, @Request() req: any) {
    const event = await this.securityService.createEvent(dto, req.user.userId);
    return ApiResponseDto.success(event, 'Security event created');
  }

  // ═══════════════════════════════════════════════════════════
  // Security Alerts
  // ═══════════════════════════════════════════════════════════

  /**
   * Get security alerts
   */
  @Get('alerts')
  @ApiOperation({ summary: 'Get security alerts' })
  async getAlerts(@Query() filters: any) {
    const result = await this.securityService.getAlerts(filters);
    return ApiResponseDto.success(result);
  }

  /**
   * Mark alert as read
   */
  @Put('alerts/:id/read')
  @ApiOperation({ summary: 'Mark alert as read' })
  async markAlertRead(@Param('id') id: string) {
    await this.securityService.markAlertRead(parseInt(id));
    return ApiResponseDto.success(null, 'Alert marked as read');
  }

  /**
   * Resolve alert
   */
  @Put('alerts/:id/resolve')
  @ApiOperation({ summary: 'Resolve alert' })
  async resolveAlert(@Param('id') id: string, @Request() req: any) {
    await this.securityService.resolveAlert(parseInt(id), req.user.userId);
    return ApiResponseDto.success(null, 'Alert resolved');
  }
}
