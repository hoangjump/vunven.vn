import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { InjectRedis } from '@nestjs-modules/ioredis';
import { JwtService } from '@nestjs/jwt';
import { ChatZonesRepository } from './chat-zones.repository';
import { MessageHistoryQueryDto, SendMessageDto } from './dto';
import { ChatRoom, ChatMessage } from './entities';
import { ContentLinkService } from '@common/services/content-link.service';
import { UsersService } from '@modules/users/users.service';
import { ModerationService } from '@modules/moderation/moderation.service';

/**
 * Chat Zones Service
 * Business logic for chat zones
 */
@Injectable()
export class ChatZonesService {
  private readonly logger = new Logger(ChatZonesService.name);
  private readonly chatHistoryPageSize: number;

  constructor(
    private readonly chatZonesRepository: ChatZonesRepository,
    private readonly configService: ConfigService,
    private readonly jwtService: JwtService,
    @InjectRedis() private readonly redis: Redis,
    private readonly contentLinkService: ContentLinkService,
    private readonly usersService: UsersService,
    private readonly moderationService: ModerationService,
  ) {
    this.chatHistoryPageSize = this.configService.get<number>(
      'CHAT_HISTORY_PAGE_SIZE',
      50,
    );
  }

  // ==================== Rooms ====================

  /**
   * Get all chat rooms with online count
   */
  async getAllRooms(): Promise<ChatRoom[]> {
    const rooms = await this.chatZonesRepository.getAllRooms();

    // Add online count for each room
    for (const room of rooms) {
      room.onlineCount = await this.getOnlineCount(room.id);
    }

    return rooms;
  }

  /**
   * Get room by ID
   */
  async getRoomById(roomId: number): Promise<ChatRoom> {
    const room = await this.chatZonesRepository.getRoomById(roomId);
    if (!room) {
      throw new NotFoundException('Room not found');
    }
    room.onlineCount = await this.getOnlineCount(roomId);
    return room;
  }

  // ==================== Messages ====================

  private readonly MAX_MESSAGES_PER_ROOM = 1000;

  /**
   * Create a new message
   */
  async createMessage(
    userId: number,
    dto: SendMessageDto,
  ): Promise<ChatMessage> {
    // Check if room exists
    if (!(await this.chatZonesRepository.roomExists(dto.roomId))) {
      throw new NotFoundException('Room not found');
    }

    // Validate: must have content or image
    if (!dto.content && !dto.imageUrl) {
      throw new NotFoundException('Message must have content or image');
    }

    this.moderationService.assertContentAllowed(dto.content);

    // Process links for regular users only (admin/staff/employee/bot can post any link)
    let processedContent = dto.content;
    if (dto.content) {
      const user = await this.usersService.findById(userId);
      const isPrivilegedUser =
        user && ['employee', 'bot', 'super_admin', 'staff'].includes(user.role);
      if (!isPrivilegedUser) {
        processedContent = await this.contentLinkService.processContentLinks(
          dto.content,
        );
      }
    }

    const message = await this.chatZonesRepository.createMessage(
      dto.roomId,
      userId,
      processedContent,
      dto.imageUrl,
    );
    const enrichedMessage = await this.chatZonesRepository.getMessageById(
      message.id,
    );

    // Transform message for real-time broadcast
    const transformedMessage = {
      id: enrichedMessage!.id,
      roomId: enrichedMessage!.roomId,
      userId: enrichedMessage!.userId,
      userName: enrichedMessage!.user?.fullName || 'Anonymous',
      userRole: enrichedMessage!.user?.role || 'user',
      userAvatar: enrichedMessage!.user?.avatar || null,
      content: enrichedMessage!.content,
      imageUrl: enrichedMessage!.imageUrl,
      createdAt: enrichedMessage!.createdAt,
    };

    // Publish real-time event via Redis
    await this.redis.publish(
      `chat_room:${dto.roomId}`,
      JSON.stringify(transformedMessage),
    );

    // Cleanup old messages (keep max 1000)
    const cleanup = await this.chatZonesRepository.deleteOldestMessages(
      dto.roomId,
      this.MAX_MESSAGES_PER_ROOM,
    );
    if (cleanup.deleted > 0) {
      this.logger.log(
        `[Chat] Cleaned ${cleanup.deleted} old messages in room ${dto.roomId} (${cleanup.imageUrls.length} images orphaned)`,
      );
    }

    this.logger.log(`Message created by user ${userId} in room ${dto.roomId}`);

    return enrichedMessage!;
  }

  /**
   * Get message history for a room
   */
  async getMessageHistory(
    roomId: number,
    query: MessageHistoryQueryDto,
  ): Promise<ChatMessage[]> {
    if (!(await this.chatZonesRepository.roomExists(roomId))) {
      throw new NotFoundException('Room not found');
    }

    return this.chatZonesRepository.getMessageHistory(roomId, query);
  }

  // ==================== Online Users ====================

  /**
   * Mark user as online in a room
   */
  async userJoinRoom(roomId: number, userId: number): Promise<void> {
    const key = `chat_room:${roomId}:online`;
    await this.redis.sadd(key, userId.toString());

    // Publish join event
    await this.redis.publish(
      `chat_room:${roomId}:user_joined`,
      JSON.stringify({ userId, roomId }),
    );

    this.logger.debug(`User ${userId} joined room ${roomId}`);
  }

  /**
   * Mark user as offline in a room
   */
  async userLeaveRoom(roomId: number, userId: number): Promise<void> {
    const key = `chat_room:${roomId}:online`;
    await this.redis.srem(key, userId.toString());

    // Publish leave event
    await this.redis.publish(
      `chat_room:${roomId}:user_left`,
      JSON.stringify({ userId, roomId }),
    );

    this.logger.debug(`User ${userId} left room ${roomId}`);
  }

  /**
   * Get online users count in a room
   */
  async getOnlineCount(roomId: number): Promise<number> {
    const key = `chat_room:${roomId}:online`;
    return this.redis.scard(key);
  }

  /**
   * Get online user IDs in a room
   */
  async getOnlineUsers(roomId: number): Promise<number[]> {
    const key = `chat_room:${roomId}:online`;
    const userIds = await this.redis.smembers(key);
    return userIds.map((id) => parseInt(id, 10));
  }

  // ==================== Auth ====================

  /**
   * Validate JWT token for WebSocket connection
   */
  async validateToken(
    token: string,
  ): Promise<{ userId: number; email: string } | null> {
    try {
      const payload = this.jwtService.verify(token);
      return { userId: payload.sub, email: payload.email };
    } catch (error) {
      return null;
    }
  }
}
