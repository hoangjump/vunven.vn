import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { EventsRepository } from './events.repository';
import { GameEvent, EventStatus } from './entities';
import { CreateEventDto, UpdateEventDto, EventQueryDto } from './dto/event.dto';

@Injectable()
export class EventsService {
  private readonly logger = new Logger(EventsService.name);

  constructor(private readonly repo: EventsRepository) {}

  /**
   * Lấy danh sách events (public)
   */
  async getActiveEvents(): Promise<GameEvent[]> {
    return this.repo.findActiveEvents();
  }

  /**
   * Lấy danh sách events (admin, có filter)
   */
  async getEvents(query: EventQueryDto) {
    const { data, total } = await this.repo.findEvents({
      status: query.status,
      type: query.type,
      isFeatured: query.isFeatured,
      page: query.page ?? 1,
      limit: query.limit ?? 10,
    });

    return {
      data,
      meta: {
        total,
        page: query.page ?? 1,
        limit: query.limit ?? 10,
        totalPages: Math.ceil(total / (query.limit ?? 10)),
      },
    };
  }

  /**
   * Lấy event theo slug (public)
   */
  async getEventBySlug(slug: string): Promise<GameEvent> {
    const event = await this.repo.findEventBySlug(slug);
    if (!event) throw new NotFoundException('Sự kiện không tồn tại');
    return event;
  }

  /**
   * Lấy event theo ID
   */
  async getEventById(id: number): Promise<GameEvent> {
    const event = await this.repo.findEventById(id);
    if (!event) throw new NotFoundException('Sự kiện không tồn tại');
    return event;
  }

  /**
   * Tạo sự kiện mới (admin)
   */
  async createEvent(dto: CreateEventDto): Promise<GameEvent> {
    // Kiểm tra slug unique
    const existing = await this.repo.findEventBySlug(dto.slug);
    if (existing) {
      throw new BadRequestException('Slug đã tồn tại');
    }

    const event = await this.repo.createEvent({
      ...dto,
      startDate: new Date(dto.startDate),
      endDate: new Date(dto.endDate),
    });

    this.logger.log(`Event created: ${event.name} (${event.slug})`);
    return event;
  }

  /**
   * Cập nhật sự kiện (admin)
   */
  async updateEvent(id: number, dto: UpdateEventDto): Promise<GameEvent> {
    const event = await this.getEventById(id);

    // Kiểm tra slug unique nếu thay đổi
    if (dto.slug && dto.slug !== event.slug) {
      const existing = await this.repo.findEventBySlug(dto.slug);
      if (existing) throw new BadRequestException('Slug đã tồn tại');
    }

    const { startDate, endDate, ...rest } = dto;
    const updateData: Partial<GameEvent> = { ...rest };
    if (startDate) updateData.startDate = new Date(startDate);
    if (endDate) updateData.endDate = new Date(endDate);

    const updated = await this.repo.updateEvent(id, updateData);
    this.logger.log(`Event updated: ${updated.name}`);
    return updated;
  }

  /**
   * Xóa sự kiện (admin)
   */
  async deleteEvent(id: number): Promise<void> {
    const event = await this.getEventById(id);
    if (event.status === EventStatus.ACTIVE) {
      throw new BadRequestException('Không thể xóa sự kiện đang diễn ra');
    }
    await this.repo.deleteEvent(id);
    this.logger.log(`Event deleted: ${event.name}`);
  }

  /**
   * Kiểm tra user có đủ điều kiện tham gia event không
   */
  async validateParticipation(
    event: GameEvent,
    userId: number,
  ): Promise<{ canPlay: boolean; reason?: string }> {
    const now = new Date();

    if (event.status !== EventStatus.ACTIVE) {
      return {
        canPlay: false,
        reason: 'Sự kiện chưa bắt đầu hoặc đã kết thúc',
      };
    }

    if (now < event.startDate || now > event.endDate) {
      return { canPlay: false, reason: 'Ngoài thời gian sự kiện' };
    }

    // Kiểm tra ngân sách
    if (event.totalBudgetXu > 0 && event.spentXu >= event.totalBudgetXu) {
      return { canPlay: false, reason: 'Ngân sách sự kiện đã hết' };
    }

    // Kiểm tra giới hạn lượt chơi trong ngày
    if (event.maxPlaysPerDay > 0) {
      const playsToday = await this.repo.countUserPlaysToday(userId, event.id);
      if (playsToday >= event.maxPlaysPerDay) {
        return {
          canPlay: false,
          reason: `Đã hết ${event.maxPlaysPerDay} lượt chơi hôm nay`,
        };
      }
    }

    return { canPlay: true };
  }
}
