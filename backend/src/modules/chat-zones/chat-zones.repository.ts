import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan } from 'typeorm';
import { ChatRoom, ChatMessage } from './entities';
import { MessageHistoryQueryDto } from './dto';

/**
 * Chat Zones Repository
 * Database operations for chat zones
 */
@Injectable()
export class ChatZonesRepository {
  constructor(
    @InjectRepository(ChatRoom)
    private readonly chatRoomRepository: Repository<ChatRoom>,
    @InjectRepository(ChatMessage)
    private readonly chatMessageRepository: Repository<ChatMessage>,
  ) {}

  // ==================== Rooms ====================

  /**
   * Get all active chat rooms
   */
  async getAllRooms(): Promise<ChatRoom[]> {
    const rooms = await this.chatRoomRepository.find({
      where: { isActive: true },
      order: { id: 'ASC' },
    });

    // Add last message for each room
    for (const room of rooms) {
      room.lastMessage = await this.getLastMessage(room.id);
    }

    return rooms;
  }

  /**
   * Get room by ID
   */
  async getRoomById(roomId: number): Promise<ChatRoom | null> {
    return this.chatRoomRepository.findOne({
      where: { id: roomId, isActive: true },
    });
  }

  /**
   * Get room by name
   */
  async getRoomByName(name: string): Promise<ChatRoom | null> {
    return this.chatRoomRepository.findOne({
      where: { name, isActive: true },
    });
  }

  /**
   * Check if room exists
   */
  async roomExists(roomId: number): Promise<boolean> {
    const count = await this.chatRoomRepository.count({
      where: { id: roomId, isActive: true },
    });
    return count > 0;
  }

  // ==================== Messages ====================

  /**
   * Create a new message
   */
  async createMessage(
    roomId: number,
    userId: number,
    content?: string,
    imageUrl?: string,
  ): Promise<ChatMessage> {
    const message = this.chatMessageRepository.create({
      roomId,
      userId,
      content: content || null,
      imageUrl: imageUrl || null,
    });
    return this.chatMessageRepository.save(message);
  }

  /**
   * Delete oldest messages to keep room under limit
   */
  async deleteOldestMessages(
    roomId: number,
    keepCount: number,
  ): Promise<{ deleted: number; imageUrls: string[] }> {
    const count = await this.chatMessageRepository.count({ where: { roomId } });
    if (count <= keepCount) return { deleted: 0, imageUrls: [] };

    const toDelete = count - keepCount;
    const oldestMessages = await this.chatMessageRepository.find({
      where: { roomId },
      order: { createdAt: 'ASC' },
      take: toDelete,
    });

    // Collect image URLs before deleting
    const imageUrls = oldestMessages
      .filter((m) => m.imageUrl)
      .map((m) => m.imageUrl);

    if (oldestMessages.length > 0) {
      await this.chatMessageRepository.remove(oldestMessages);
    }
    return { deleted: oldestMessages.length, imageUrls };
  }

  /**
   * Get message history with cursor-based pagination
   */
  async getMessageHistory(
    roomId: number,
    query: MessageHistoryQueryDto,
  ): Promise<ChatMessage[]> {
    const qb = this.chatMessageRepository
      .createQueryBuilder('message')
      .leftJoinAndSelect('message.user', 'user')
      .where('message.roomId = :roomId', { roomId });

    if (query.cursor) {
      qb.andWhere('message.id < :cursor', { cursor: query.cursor });
    }

    qb.orderBy('message.createdAt', 'DESC')
      .addOrderBy('message.id', 'DESC')
      .take(query.limit || 50);

    const messages = await qb.getMany();

    // Reverse to get chronological order
    return messages.reverse();
  }

  /**
   * Get message by ID
   */
  async getMessageById(messageId: number): Promise<ChatMessage | null> {
    return this.chatMessageRepository.findOne({
      where: { id: messageId },
      relations: ['user'],
    });
  }

  /**
   * Get last message in a room
   */
  async getLastMessage(roomId: number): Promise<ChatMessage | null> {
    return this.chatMessageRepository.findOne({
      where: { roomId },
      order: { createdAt: 'DESC' },
      relations: ['user'],
    });
  }

  /**
   * Get messages count for a room
   */
  async getMessagesCount(roomId: number): Promise<number> {
    return this.chatMessageRepository.count({ where: { roomId } });
  }

  /**
   * Delete old messages (for cleanup)
   */
  async deleteOldMessages(roomId: number, beforeDate: Date): Promise<number> {
    const result = await this.chatMessageRepository.delete({
      roomId,
      createdAt: LessThan(beforeDate),
    });
    return result.affected || 0;
  }

  // ==================== Admin Methods ====================

  /**
   * Get all zones for admin (including inactive)
   */
  async findAllForAdmin(): Promise<any[]> {
    const rooms = await this.chatRoomRepository.find({
      order: { id: 'ASC' },
    });

    const result = [];
    for (const room of rooms) {
      const messagesCount = await this.getMessagesCount(room.id);
      result.push({
        zoneId: room.id,
        name: room.name,
        slug: room.slug || room.name.toLowerCase().replace(/\s+/g, '-'),
        description: room.description,
        iconEmoji: room.iconEmoji || '💬',
        isActive: room.isActive,
        sortOrder: room.sortOrder || 0,
        createdAt: room.createdAt,
        _count: {
          messages: messagesCount,
        },
      });
    }

    return result;
  }

  /**
   * Get messages for admin
   */
  async findMessagesForAdmin(
    zoneId: number,
    page: number,
    limit: number,
  ): Promise<any[]> {
    const messages = await this.chatMessageRepository.find({
      where: { roomId: zoneId },
      relations: ['user'],
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return messages.map((msg) => ({
      messageId: msg.id,
      zoneId: msg.roomId,
      userId: msg.userId,
      content: msg.content,
      imageUrl: msg.imageUrl || null,
      createdAt: msg.createdAt,
      isDeleted: false,
      user: msg.user
        ? {
            userId: msg.user.userId,
            fullName: msg.user.fullName,
            email: msg.user.email,
            avatar: msg.user.avatar || null,
          }
        : null,
    }));
  }

  /**
   * Create a new zone
   */
  async createZone(dto: any): Promise<ChatRoom> {
    const room = this.chatRoomRepository.create({
      name: dto.name,
      slug: dto.slug,
      description: dto.description,
      iconEmoji: dto.iconEmoji || '💬',
      isActive: dto.isActive !== false,
      sortOrder: dto.sortOrder || 0,
    });
    return this.chatRoomRepository.save(room);
  }

  /**
   * Update a zone
   */
  async updateZone(zoneId: number, dto: any): Promise<ChatRoom> {
    await this.chatRoomRepository.update(zoneId, dto);
    return this.chatRoomRepository.findOne({ where: { id: zoneId } });
  }

  /**
   * Delete a zone
   */
  async deleteZone(zoneId: number): Promise<void> {
    // Delete all messages first
    await this.chatMessageRepository.delete({ roomId: zoneId });
    // Then delete the room
    await this.chatRoomRepository.delete(zoneId);
  }

  /**
   * Delete a message
   */
  async deleteMessage(messageId: number): Promise<void> {
    await this.chatMessageRepository.delete(messageId);
  }
}
