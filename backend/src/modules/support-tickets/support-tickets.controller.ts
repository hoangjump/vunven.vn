import {
  Controller,
  Get,
  Post,
  Put,
  Param,
  Body,
  Query,
  UseGuards,
  ParseIntPipe,
  Req,
} from '@nestjs/common';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@modules/auth/guards/roles.guard';
import { Roles } from '@modules/auth/decorators/roles.decorator';
import { SupportTicketsService } from './support-tickets.service';
import {
  CreateTicketDto,
  ReplyTicketDto,
  UpdateTicketStatusDto,
  AssignTicketDto,
  UpdateTicketPriorityDto,
  TicketQueryDto,
} from './dto/support-ticket.dto';

@Controller('support-tickets')
export class SupportTicketsController {
  constructor(private readonly service: SupportTicketsService) {}

  // ══════════════════════════════════════════════════════════
  // User Endpoints
  // ══════════════════════════════════════════════════════════

  /** Create a new support ticket */
  @Post()
  @UseGuards(JwtAuthGuard)
  async create(@Req() req: any, @Body() dto: CreateTicketDto) {
    const ticket = await this.service.create(req.user.userId, dto);
    return {
      success: true,
      data: ticket,
      message: `Ticket ${ticket.ticketNumber} đã được tạo`,
    };
  }

  /** Get user's tickets */
  @Get('my')
  @UseGuards(JwtAuthGuard)
  async getMyTickets(
    @Req() req: any,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const parsedPage = Math.max(Number(page) || 1, 1);
    const parsedLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);
    const result = await this.service.getUserTickets(
      req.user.userId,
      parsedPage,
      parsedLimit,
    );
    return { success: true, ...result };
  }

  /** Get ticket detail (user) */
  @Get('my/:id')
  @UseGuards(JwtAuthGuard)
  async getMyTicketDetail(
    @Req() req: any,
    @Param('id', ParseIntPipe) id: number,
  ) {
    const ticket = await this.service.getUserTicketDetail(req.user.userId, id);
    return { success: true, data: ticket };
  }

  /** Reply to ticket (user) */
  @Post('my/:id/reply')
  @UseGuards(JwtAuthGuard)
  async reply(
    @Req() req: any,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ReplyTicketDto,
  ) {
    const reply = await this.service.userReply(req.user.userId, id, dto);
    return { success: true, data: reply, message: 'Đã gửi tin nhắn' };
  }

  /** Close ticket (user) */
  @Put('my/:id/close')
  @UseGuards(JwtAuthGuard)
  async close(@Req() req: any, @Param('id', ParseIntPipe) id: number) {
    await this.service.userClose(req.user.userId, id);
    return { success: true, message: 'Ticket đã được đóng' };
  }

  // ══════════════════════════════════════════════════════════
  // Admin/Staff Endpoints
  // ══════════════════════════════════════════════════════════

  /** Get all tickets with filters (admin) */
  @Get('admin/all')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'admin', 'support')
  async getAll(@Query() query: TicketQueryDto) {
    const result = await this.service.getAll(query);
    return { success: true, ...result };
  }

  /** Get ticket stats (admin) */
  @Get('admin/stats')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'admin', 'support')
  async getStats() {
    const stats = await this.service.getStats();
    return { success: true, data: stats };
  }

  /** Get ticket detail with all replies including internal notes (admin) */
  @Get('admin/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'admin', 'support')
  async getAdminDetail(@Param('id', ParseIntPipe) id: number) {
    const ticket = await this.service.getAdminTicketDetail(id);
    return { success: true, data: ticket };
  }

  /** Staff replies to a ticket */
  @Post('admin/:id/reply')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'admin', 'support')
  async staffReply(
    @Req() req: any,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ReplyTicketDto,
  ) {
    const reply = await this.service.staffReply(req.user.userId, id, dto);
    return { success: true, data: reply, message: 'Đã gửi phản hồi' };
  }

  /** Update ticket status (admin) */
  @Put('admin/:id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'admin', 'support')
  async updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateTicketStatusDto,
  ) {
    await this.service.updateStatus(id, dto);
    return { success: true, message: 'Đã cập nhật trạng thái' };
  }

  /** Assign ticket to staff (admin) */
  @Put('admin/:id/assign')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'admin')
  async assign(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AssignTicketDto,
  ) {
    await this.service.assign(id, dto);
    return { success: true, message: 'Đã phân công ticket' };
  }

  /** Update ticket priority (admin) */
  @Put('admin/:id/priority')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'admin', 'support')
  async updatePriority(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateTicketPriorityDto,
  ) {
    await this.service.updatePriority(id, dto);
    return { success: true, message: 'Đã cập nhật độ ưu tiên' };
  }
}
