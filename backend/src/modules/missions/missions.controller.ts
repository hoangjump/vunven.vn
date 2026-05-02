import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  Req,
  UseGuards,
  ParseIntPipe,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@modules/auth/guards/roles.guard';
import { MissionsService } from './missions.service';
import {
  CreateMissionDto,
  UpdateMissionDto,
  SubmitMissionDto,
  ReviewSubmissionDto,
} from './dto';
import { ApiResponseDto } from '@common/dto/api-response.dto';

@ApiTags('missions')
@Controller('missions')
export class MissionsController {
  constructor(private readonly missionsService: MissionsService) {}

  // ─── User Endpoints ────────────────────────────────────

  /**
   * Get active missions for current user
   * GET /missions
   */
  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Danh sách nhiệm vụ đang hoạt động' })
  async getActiveMissions(@Req() req: any) {
    const result = await this.missionsService.getActiveMissions(
      req.user.userId,
    );
    return ApiResponseDto.success(result);
  }

  /**
   * Submit mission proof
   * POST /missions/submit
   */
  @Post('submit')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Gửi minh chứng nhiệm vụ' })
  async submitMission(@Req() req: any, @Body() dto: SubmitMissionDto) {
    const result = await this.missionsService.submitMission(
      req.user.userId,
      dto,
    );
    return ApiResponseDto.success(result, 'Đã gửi minh chứng, chờ duyệt');
  }

  /**
   * Get my submissions
   * GET /missions/my-submissions
   */
  @Get('my-submissions')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Lịch sử gửi nhiệm vụ của tôi' })
  async getMySubmissions(@Req() req: any) {
    const result = await this.missionsService.getMySubmissions(req.user.userId);
    return ApiResponseDto.success(result);
  }

  // ─── Staff/Admin Endpoints ─────────────────────────────

  /**
   * Get all submissions for review
   * GET /missions/submissions?status=pending
   */
  @Get('submissions')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Staff] Danh sách submissions cần duyệt' })
  async getSubmissions(@Query('status') status?: string) {
    const result = await this.missionsService.getPendingSubmissions(status);
    return ApiResponseDto.success(result);
  }

  /**
   * Review a submission
   * PUT /missions/submissions/:id/review
   */
  @Put('submissions/:id/review')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Staff] Duyệt/từ chối submission' })
  async reviewSubmission(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ReviewSubmissionDto,
    @Req() req: any,
  ) {
    const result = await this.missionsService.reviewSubmission(
      id,
      dto,
      req.user.userId,
    );
    return ApiResponseDto.success(result);
  }

  // ─── Admin CRUD ────────────────────────────────────────

  /**
   * Get all missions (admin)
   * GET /missions/admin/all
   */
  @Get('admin/all')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Admin] Tất cả nhiệm vụ' })
  async getAllMissions() {
    const result = await this.missionsService.getAllMissions();
    return ApiResponseDto.success(result);
  }

  /**
   * Create mission
   * POST /missions/admin
   */
  @Post('admin')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Admin] Tạo nhiệm vụ mới' })
  async createMission(@Body() dto: CreateMissionDto, @Req() req: any) {
    const result = await this.missionsService.createMission(
      dto,
      req.user.userId,
    );
    return ApiResponseDto.success(result);
  }

  /**
   * Update mission
   * PUT /missions/admin/:id
   */
  @Put('admin/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Admin] Cập nhật nhiệm vụ' })
  async updateMission(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateMissionDto,
  ) {
    const result = await this.missionsService.updateMission(id, dto);
    return ApiResponseDto.success(result);
  }

  /**
   * Delete mission
   * DELETE /missions/admin/:id
   */
  @Delete('admin/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Admin] Xóa nhiệm vụ' })
  async deleteMission(@Param('id', ParseIntPipe) id: number) {
    await this.missionsService.deleteMission(id);
    return ApiResponseDto.success(null, 'Đã xóa nhiệm vụ');
  }

  /**
   * Ban user from missions
   * POST /missions/admin/ban
   */
  @Post('admin/ban')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Admin] Chặn user khỏi hệ thống nhiệm vụ' })
  async banUser(
    @Body() body: { userId: number; reason: string },
    @Req() req: any,
  ) {
    const result = await this.missionsService.banUser(
      body.userId,
      body.reason,
      req.user.userId,
    );
    return ApiResponseDto.success(result, 'Đã chặn user');
  }

  /**
   * Unban user
   * DELETE /missions/admin/ban/:userId
   */
  @Delete('admin/ban/:userId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Admin] Bỏ chặn user' })
  async unbanUser(@Param('userId', ParseIntPipe) userId: number) {
    await this.missionsService.unbanUser(userId);
    return ApiResponseDto.success(null, 'Đã bỏ chặn');
  }

  /**
   * Get banned users list
   * GET /missions/admin/banned
   */
  @Get('admin/banned')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[Admin] Danh sách user bị chặn' })
  async getBannedUsers() {
    const result = await this.missionsService.getBannedUsers();
    return ApiResponseDto.success(result);
  }
}
