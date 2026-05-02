import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan, MoreThan } from 'typeorm';
import { TelegramLinkCode } from './entities/telegram-link-code.entity';

/**
 * Telegram Bot Repository
 * Database operations for Telegram link codes
 */
@Injectable()
export class TelegramBotRepository {
  constructor(
    @InjectRepository(TelegramLinkCode)
    private readonly linkCodeRepository: Repository<TelegramLinkCode>,
  ) {}

  /**
   * Create new link code
   */
  async createLinkCode(
    telegramUserId: string,
    code: string,
    expiresAt: Date,
    chatId?: number,
  ): Promise<TelegramLinkCode> {
    const linkCode = this.linkCodeRepository.create({
      telegramUserId,
      code,
      expiresAt,
      chatId,
      isUsed: false,
    });
    return this.linkCodeRepository.save(linkCode);
  }

  /**
   * Create new link token (for web redirect flow)
   */
  async createLinkToken(
    telegramUserId: string,
    token: string,
    expiresAt: Date,
    chatId?: number,
  ): Promise<TelegramLinkCode> {
    const linkToken = this.linkCodeRepository.create({
      telegramUserId,
      token,
      expiresAt,
      chatId,
      isUsed: false,
    });
    return this.linkCodeRepository.save(linkToken);
  }

  /**
   * Find valid token (not expired, not used)
   */
  async findValidToken(token: string): Promise<TelegramLinkCode | null> {
    return this.linkCodeRepository.findOne({
      where: {
        token,
        isUsed: false,
        expiresAt: MoreThan(new Date()),
      },
    });
  }

  /**
   * Find link code by code
   */
  async findByCode(code: string): Promise<TelegramLinkCode | null> {
    return this.linkCodeRepository.findOne({
      where: { code },
    });
  }

  /**
   * Find active link code for telegram user
   */
  async findActiveByTelegramUserId(
    telegramUserId: string,
  ): Promise<TelegramLinkCode | null> {
    return this.linkCodeRepository.findOne({
      where: {
        telegramUserId,
        isUsed: false,
      },
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Mark code as used
   */
  async markAsUsed(id: number): Promise<void> {
    await this.linkCodeRepository.update(id, { isUsed: true });
  }

  /**
   * Clean up expired and used codes
   */
  async cleanupExpiredCodes(): Promise<number> {
    const result = await this.linkCodeRepository.delete([
      { isUsed: true },
      { expiresAt: LessThan(new Date()) },
    ]);
    return result.affected || 0;
  }

  /**
   * Delete codes by telegram user ID
   */
  async deleteByTelegramUserId(telegramUserId: string): Promise<void> {
    await this.linkCodeRepository.delete({ telegramUserId });
  }
}
