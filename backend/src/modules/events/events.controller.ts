import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  ParseIntPipe,
} from '@nestjs/common';
import { EventsService } from './events.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CreateEventDto, UpdateEventDto, EventQueryDto } from './dto/event.dto';

/**
 * Events Controller
 * Public + Admin endpoints cho sự kiện
 */
@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  // ─── Public ──────────────────────────────────────────

  /**
   * GET /api/v1/events/active
   * Lấy danh sách sự kiện đang diễn ra (public)
   */
  @Get('active')
  async getActiveEvents() {
    const data = await this.eventsService.getActiveEvents();
    return { success: true, data };
  }

  /**
   * GET /api/v1/events/slug/:slug
   * Lấy chi tiết sự kiện theo slug (public)
   */
  @Get('slug/:slug')
  async getEventBySlug(@Param('slug') slug: string) {
    const data = await this.eventsService.getEventBySlug(slug);
    return { success: true, data };
  }

  /**
   * GET /api/v1/events/:id
   * Lấy chi tiết sự kiện theo ID
   */
  @Get(':id')
  async getEventById(@Param('id', ParseIntPipe) id: number) {
    const data = await this.eventsService.getEventById(id);
    return { success: true, data };
  }

  // ─── Admin ───────────────────────────────────────────

  /**
   * GET /api/v1/events
   * Lấy danh sách events (admin, có filter & pagination)
   */
  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  async getEvents(@Query() query: EventQueryDto) {
    const result = await this.eventsService.getEvents(query);
    return { success: true, ...result };
  }

  /**
   * POST /api/v1/events
   * Tạo sự kiện mới (admin)
   */
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  async createEvent(@Body() dto: CreateEventDto) {
    const data = await this.eventsService.createEvent(dto);
    return { success: true, data, message: 'Tạo sự kiện thành công' };
  }

  /**
   * PUT /api/v1/events/:id
   * Cập nhật sự kiện (admin)
   */
  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  async updateEvent(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateEventDto,
  ) {
    const data = await this.eventsService.updateEvent(id, dto);
    return { success: true, data, message: 'Cập nhật sự kiện thành công' };
  }

  /**
   * DELETE /api/v1/events/:id
   * Xóa sự kiện (admin)
   */
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin')
  async deleteEvent(@Param('id', ParseIntPipe) id: number) {
    await this.eventsService.deleteEvent(id);
    return { success: true, message: 'Xóa sự kiện thành công' };
  }
}
