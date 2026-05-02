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
import { Request } from 'express';
import { MinigamesService } from './minigames.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtPayload } from '../../common/interfaces';
import {
  CreateMinigameDto,
  UpdateMinigameDto,
  PlayGameDto,
  SubmitScoreDto,
  LeaderboardQueryDto,
} from './dto/minigame.dto';

/**
 * Minigames Controller
 * Endpoints cho chơi game và quản lý minigame
 */
@Controller('minigames')
export class MinigamesController {
  constructor(private readonly minigamesService: MinigamesService) {}

  // ─── Gameplay (User) ─────────────────────────────────

  /**
   * POST /api/v1/minigames/play
   * Bắt đầu lượt chơi
   */
  @Post('play')
  @UseGuards(JwtAuthGuard)
  async play(
    @CurrentUser() user: JwtPayload,
    @Req() req: Request,
    @Body() dto: PlayGameDto,
  ) {
    const ip = req.ip ?? req.socket.remoteAddress;
    const ua = req.headers['user-agent'];
    const result = await this.minigamesService.startPlay(user.sub, dto, ip, ua);
    return { success: true, data: result };
  }

  /**
   * POST /api/v1/minigames/submit-score
   * Submit hạt gạo cho Phaser games
   */
  @Post('submit-score')
  @UseGuards(JwtAuthGuard)
  async submitScore(
    @CurrentUser() user: JwtPayload,
    @Body() dto: SubmitScoreDto,
  ) {
    const result = await this.minigamesService.submitScore(user.sub, dto);
    return { success: true, data: result };
  }

  /**
   * GET /api/v1/minigames/history
   * Lịch sử chơi của user
   */
  @Get('history')
  @UseGuards(JwtAuthGuard)
  async getHistory(
    @CurrentUser() user: JwtPayload,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 20,
  ) {
    const result = await this.minigamesService.getUserHistory(
      user.sub,
      page,
      limit,
    );
    return { success: true, ...result };
  }

  /**
   * GET /api/v1/minigames/leaderboard
   * Bảng xếp hạng
   */
  @Get('leaderboard')
  async getLeaderboard(@Query() query: LeaderboardQueryDto) {
    const data = await this.minigamesService.getLeaderboard(query);
    return { success: true, data };
  }

  // ─── Admin ───────────────────────────────────────────

  /**
   * POST /api/v1/minigames
   * Tạo minigame mới (admin)
   */
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  async createMinigame(@Body() dto: CreateMinigameDto) {
    const data = await this.minigamesService.createMinigame(dto);
    return { success: true, data, message: 'Tạo minigame thành công' };
  }

  /**
   * PUT /api/v1/minigames/:id
   * Cập nhật minigame (admin)
   */
  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  async updateMinigame(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateMinigameDto,
  ) {
    const data = await this.minigamesService.updateMinigame(id, dto);
    return { success: true, data, message: 'Cập nhật minigame thành công' };
  }

  /**
   * DELETE /api/v1/minigames/:id
   * Xóa minigame (admin)
   */
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  async deleteMinigame(@Param('id', ParseIntPipe) id: number) {
    await this.minigamesService.deleteMinigame(id);
    return { success: true, message: 'Xóa minigame thành công' };
  }
}
