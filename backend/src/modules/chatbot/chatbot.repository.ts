import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ChatbotSession } from './entities/chatbot-session.entity';

/**
 * Chatbot Repository
 * Database operations for chatbot sessions
 */
@Injectable()
export class ChatbotRepository {
  constructor(
    @InjectRepository(ChatbotSession)
    private readonly sessionRepository: Repository<ChatbotSession>,
  ) {}

  /**
   * Find session by platform and platform user ID
   */
  async findByPlatformUserId(
    platform: 'messenger' | 'telegram',
    platformUserId: string,
  ): Promise<ChatbotSession | null> {
    return this.sessionRepository.findOne({
      where: { platform, platformUserId },
      relations: ['user'],
    });
  }

  /**
   * Find all sessions for a user
   */
  async findByUserId(userId: number): Promise<ChatbotSession[]> {
    return this.sessionRepository.find({
      where: { userId },
    });
  }

  /**
   * Find session for a user by platform
   */
  async findByUserIdAndPlatform(
    userId: number,
    platform: 'messenger' | 'telegram',
  ): Promise<ChatbotSession | null> {
    return this.sessionRepository.findOne({
      where: { userId, platform, isActive: true },
      relations: ['user'],
    });
  }

  /**
   * Create new chatbot session
   */
  async create(data: Partial<ChatbotSession>): Promise<ChatbotSession> {
    const session = this.sessionRepository.create(data);
    return this.sessionRepository.save(session);
  }

  /**
   * Update session
   */
  async update(
    id: number,
    data: Partial<ChatbotSession>,
  ): Promise<ChatbotSession | null> {
    await this.sessionRepository.update(id, data);
    return this.sessionRepository.findOne({ where: { id } });
  }

  /**
   * Delete session
   */
  async delete(id: number): Promise<void> {
    await this.sessionRepository.delete(id);
  }

  /**
   * Delete session by platform and platform user ID
   */
  async deleteByPlatformUserId(
    platform: 'messenger' | 'telegram',
    platformUserId: string,
  ): Promise<void> {
    await this.sessionRepository.delete({ platform, platformUserId });
  }

  /**
   * Delete session by platform and user ID
   */
  async deleteByUserIdAndPlatform(
    platform: 'messenger' | 'telegram',
    userId: number,
  ): Promise<void> {
    await this.sessionRepository.delete({ platform, userId });
  }

  /**
   * Check if user is logged in via chatbot
   */
  async isUserLoggedIn(
    platform: 'messenger' | 'telegram',
    platformUserId: string,
  ): Promise<boolean> {
    const session = await this.findByPlatformUserId(platform, platformUserId);
    return session !== null && session.isActive;
  }
}
