import {
  Injectable,
  Logger,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  SupportTicket,
  SupportTicketReply,
} from './entities/support-ticket.entity';
import { NotificationsService } from '@modules/notifications/notifications.service';
import {
  CreateTicketDto,
  ReplyTicketDto,
  UpdateTicketStatusDto,
  AssignTicketDto,
  UpdateTicketPriorityDto,
  TicketQueryDto,
  TicketStatus,
} from './dto/support-ticket.dto';
import { BrandContextService, appBrandShortCode, normalizeAppBrand } from '@common/brand';

@Injectable()
export class SupportTicketsService {
  private readonly logger = new Logger(SupportTicketsService.name);

  constructor(
    @InjectRepository(SupportTicket)
    private readonly ticketRepo: Repository<SupportTicket>,
    @InjectRepository(SupportTicketReply)
    private readonly replyRepo: Repository<SupportTicketReply>,
    private readonly notificationsService: NotificationsService,
    private readonly brandContext: BrandContextService,
  ) {}

  // ══════════════════════════════════════════════════════════
  // User Operations
  // ══════════════════════════════════════════════════════════

  /**
   * Create a new support ticket (user)
   */
  async create(userId: number, dto: CreateTicketDto): Promise<SupportTicket> {
    // Rate limit: max 5 open tickets per user
    const openCount = await this.ticketRepo.count({
      where: {
        userId,
        status: 'open',
        brand: this.brandContext.brandId,
      },
    });
    if (openCount >= 5) {
      throw new BadRequestException(
        'Bạn đã có 5 ticket đang mở. Vui lòng đợi xử lý xong trước.',
      );
    }

    const ticketNumber = this.generateTicketNumber();

    const ticket = this.ticketRepo.create({
      userId,
      brand: this.brandContext.brandId,
      sourceApp: this.brandContext.sourceApp,
      ticketNumber,
      subject: dto.subject,
      category: dto.category || 'general',
      priority: 'normal',
      status: 'open',
      relatedType: dto.relatedType || null,
      relatedId: dto.relatedId || null,
      attachments: dto.attachments || [],
    });

    const saved = await this.ticketRepo.save(ticket);

    // Create initial message as first reply
    await this.replyRepo.save(
      this.replyRepo.create({
        ticketId: saved.id,
        userId,
        message: dto.message,
        isStaff: false,
        isInternalNote: false,
        attachments: dto.attachments || [],
      }),
    );

    this.logger.log(
      `Ticket ${ticketNumber} created by user ${userId}: ${dto.subject}`,
    );
    return saved;
  }

  /**
   * Get user's tickets with pagination
   */
  async getUserTickets(
    userId: number,
    page = 1,
    limit = 20,
  ): Promise<{ data: SupportTicket[]; total: number }> {
    const [data, total] = await this.ticketRepo.findAndCount({
      where: { userId, brand: this.brandContext.brandId },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { data, total };
  }

  /**
   * Get ticket detail with replies (user — excludes internal notes)
   */
  async getUserTicketDetail(
    userId: number,
    ticketId: number,
  ): Promise<SupportTicket> {
    const ticket = await this.ticketRepo.findOne({
      where: { id: ticketId, userId, brand: this.brandContext.brandId },
    });
    if (!ticket) {
      throw new NotFoundException('Không tìm thấy ticket');
    }

    const replies = await this.replyRepo.find({
      where: { ticketId, isInternalNote: false },
      order: { createdAt: 'ASC' },
    });

    ticket.replies = replies;
    return ticket;
  }

  /**
   * User replies to their ticket
   */
  async userReply(
    userId: number,
    ticketId: number,
    dto: ReplyTicketDto,
  ): Promise<SupportTicketReply> {
    const ticket = await this.ticketRepo.findOne({
      where: { id: ticketId, userId, brand: this.brandContext.brandId },
    });
    if (!ticket) {
      throw new NotFoundException('Không tìm thấy ticket');
    }

    if (ticket.status === 'closed') {
      throw new BadRequestException('Ticket đã đóng. Vui lòng tạo ticket mới.');
    }

    const reply = await this.replyRepo.save(
      this.replyRepo.create({
        ticketId,
        userId,
        message: dto.message,
        isStaff: false,
        isInternalNote: false,
        attachments: dto.attachments || [],
      }),
    );

    // If ticket was waiting_user or resolved, reopen it
    if (ticket.status === 'waiting_user' || ticket.status === 'resolved') {
      await this.ticketRepo.update(ticketId, {
        status: 'open',
      });
    }

    return reply;
  }

  /**
   * User closes their own ticket
   */
  async userClose(userId: number, ticketId: number): Promise<void> {
    const ticket = await this.ticketRepo.findOne({
      where: { id: ticketId, userId, brand: this.brandContext.brandId },
    });
    if (!ticket) {
      throw new NotFoundException('Không tìm thấy ticket');
    }

    await this.ticketRepo.update(ticketId, {
      status: 'closed',
      closedAt: new Date(),
    });
  }

  // ══════════════════════════════════════════════════════════
  // Admin/Staff Operations
  // ══════════════════════════════════════════════════════════

  /**
   * Get all tickets with filters (admin)
   */
  async getAll(
    query: TicketQueryDto,
  ): Promise<{ data: SupportTicket[]; total: number }> {
    const page = query.page || 1;
    const limit = Math.min(query.limit || 20, 100);

    const qb = this.ticketRepo
      .createQueryBuilder('ticket')
      .orderBy('ticket.created_at', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (query.status) {
      qb.andWhere('ticket.status = :status', { status: query.status });
    }
    if (query.category) {
      qb.andWhere('ticket.category = :category', { category: query.category });
    }
    if (query.priority) {
      qb.andWhere('ticket.priority = :priority', { priority: query.priority });
    }
    if (query.assignedTo) {
      qb.andWhere('ticket.assigned_to = :assignedTo', {
        assignedTo: query.assignedTo,
      });
    }
    if (query.brand) {
      qb.andWhere('ticket.brand = :brand', {
        brand: normalizeAppBrand(query.brand),
      });
    }

    const [data, total] = await qb.getManyAndCount();
    return { data, total };
  }

  /**
   * Get ticket detail with ALL replies including internal notes (admin)
   */
  async getAdminTicketDetail(ticketId: number): Promise<SupportTicket> {
    const ticket = await this.ticketRepo.findOne({ where: { id: ticketId } });
    if (!ticket) {
      throw new NotFoundException('Không tìm thấy ticket');
    }

    const replies = await this.replyRepo.find({
      where: { ticketId },
      order: { createdAt: 'ASC' },
    });

    ticket.replies = replies;
    return ticket;
  }

  /**
   * Staff replies to a ticket
   */
  async staffReply(
    staffId: number,
    ticketId: number,
    dto: ReplyTicketDto,
  ): Promise<SupportTicketReply> {
    const ticket = await this.ticketRepo.findOne({
      where: { id: ticketId },
    });
    if (!ticket) {
      throw new NotFoundException('Không tìm thấy ticket');
    }

    const reply = await this.replyRepo.save(
      this.replyRepo.create({
        ticketId,
        userId: staffId,
        message: dto.message,
        isStaff: true,
        isInternalNote: dto.isInternalNote || false,
      }),
    );

    // Auto-update status to in_progress if still open (only for non-internal notes)
    if (!dto.isInternalNote && ticket.status === 'open') {
      await this.ticketRepo.update(ticketId, { status: 'in_progress' });
    }

    // If replying to user (not internal note), set status to waiting_user
    if (!dto.isInternalNote && ticket.status !== 'waiting_user') {
      await this.ticketRepo.update(ticketId, { status: 'waiting_user' });
    }

    // Send notification to user when staff replies (not internal note)
    if (!dto.isInternalNote) {
      try {
        await this.brandContext.runForBrand(ticket.brand, ticket.sourceApp, () =>
          this.notificationsService.create(
            ticket.userId,
            `💬 Phản hồi từ hỗ trợ viên`,
            `Yêu cầu "${ticket.subject}" có phản hồi mới. Bấm để xem chi tiết.`,
            'system' as any,
            `/support/tickets`,
          ),
        );
      } catch {
        /* never block reply flow */
      }
    }

    return reply;
  }

  /**
   * Update ticket status (admin)
   */
  async updateStatus(
    ticketId: number,
    dto: UpdateTicketStatusDto,
  ): Promise<void> {
    const ticket = await this.ticketRepo.findOne({ where: { id: ticketId } });
    if (!ticket) {
      throw new NotFoundException('Không tìm thấy ticket');
    }

    const updateData: Partial<SupportTicket> = { status: dto.status };
    if (
      dto.status === TicketStatus.CLOSED ||
      dto.status === TicketStatus.RESOLVED
    ) {
      updateData.closedAt = new Date();
    }

    await this.ticketRepo.update(ticketId, updateData);
  }

  /**
   * Assign ticket to staff (admin)
   */
  async assign(ticketId: number, dto: AssignTicketDto): Promise<void> {
    const ticket = await this.ticketRepo.findOne({ where: { id: ticketId } });
    if (!ticket) {
      throw new NotFoundException('Không tìm thấy ticket');
    }

    await this.ticketRepo.update(ticketId, {
      assignedTo: dto.assignedTo,
      status: ticket.status === 'open' ? 'in_progress' : ticket.status,
    });
  }

  /**
   * Update ticket priority (admin)
   */
  async updatePriority(
    ticketId: number,
    dto: UpdateTicketPriorityDto,
  ): Promise<void> {
    const ticket = await this.ticketRepo.findOne({ where: { id: ticketId } });
    if (!ticket) {
      throw new NotFoundException('Không tìm thấy ticket');
    }

    await this.ticketRepo.update(ticketId, { priority: dto.priority });
  }

  /**
   * Get ticket stats (admin dashboard)
   */
  async getStats(): Promise<{
    total: number;
    open: number;
    inProgress: number;
    waitingUser: number;
    resolved: number;
    closed: number;
    avgResponseTimeHours: number | null;
  }> {
    const stats = await this.ticketRepo
      .createQueryBuilder('t')
      .select('t.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .where('t.brand = :brand', { brand: this.brandContext.brandId })
      .groupBy('t.status')
      .getRawMany();

    const statusMap: Record<string, number> = {};
    let total = 0;
    for (const row of stats) {
      statusMap[row.status] = parseInt(row.count, 10);
      total += parseInt(row.count, 10);
    }

    // Calculate average first response time for tickets with staff replies
    const avgResult = await this.replyRepo
      .createQueryBuilder('r')
      .innerJoin('support_tickets', 't', 't.id = r.ticket_id')
      .select(
        'AVG(EXTRACT(EPOCH FROM (r.created_at - t.created_at)) / 3600)',
        'avg_hours',
      )
      .where('r.is_staff = true')
      .andWhere('t.brand = :brand', { brand: this.brandContext.brandId })
      .andWhere('r.is_internal_note = false')
      .andWhere(
        'r.id = (SELECT MIN(r2.id) FROM support_ticket_replies r2 WHERE r2.ticket_id = r.ticket_id AND r2.is_staff = true AND r2.is_internal_note = false)',
      )
      .getRawOne();

    return {
      total,
      open: statusMap['open'] || 0,
      inProgress: statusMap['in_progress'] || 0,
      waitingUser: statusMap['waiting_user'] || 0,
      resolved: statusMap['resolved'] || 0,
      closed: statusMap['closed'] || 0,
      avgResponseTimeHours: avgResult?.avg_hours
        ? parseFloat(parseFloat(avgResult.avg_hours).toFixed(1))
        : null,
    };
  }

  // ══════════════════════════════════════════════════════════
  // Helpers
  // ══════════════════════════════════════════════════════════

  /**
   * Generate human-readable ticket number: TV-XXXXXX / VV-XXXXXX
   */
  private generateTicketNumber(): string {
    const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let result = `${appBrandShortCode(this.brandContext.brandId)}-`;
    for (let i = 0; i < 6; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }
}
