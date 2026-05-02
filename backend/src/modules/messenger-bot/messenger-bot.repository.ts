import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan, MoreThan } from 'typeorm';
import { MessengerLinkToken } from './entities/messenger-link-token.entity';

/**
 * Messenger Bot Repository
 * Database operations for Messenger link tokens
 */
@Injectable()
export class MessengerBotRepository {
  constructor(
    @InjectRepository(MessengerLinkToken)
    private readonly linkTokenRepository: Repository<MessengerLinkToken>,
  ) {}

  /**
   * Create new link token
   */
  async createLinkToken(
    psid: string,
    token: string,
    expiresAt: Date,
  ): Promise<MessengerLinkToken> {
    const linkToken = this.linkTokenRepository.create({
      psid,
      token,
      expiresAt,
      isUsed: false,
    });
    return this.linkTokenRepository.save(linkToken);
  }

  /**
   * Find link token by token value
   */
  async findByToken(token: string): Promise<MessengerLinkToken | null> {
    return this.linkTokenRepository.findOne({
      where: { token },
    });
  }

  /**
   * Find valid (not used, not expired) link token
   */
  async findValidToken(token: string): Promise<MessengerLinkToken | null> {
    return this.linkTokenRepository.findOne({
      where: {
        token,
        isUsed: false,
        expiresAt: MoreThan(new Date()),
      },
    });
  }

  /**
   * Find active link token for PSID
   */
  async findActiveByPsid(psid: string): Promise<MessengerLinkToken | null> {
    return this.linkTokenRepository.findOne({
      where: {
        psid,
        isUsed: false,
        expiresAt: MoreThan(new Date()),
      },
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Mark token as used and link to user
   */
  async markAsUsed(id: number, userId: number): Promise<void> {
    await this.linkTokenRepository.update(id, {
      isUsed: true,
      userId,
    });
  }

  /**
   * Clean up expired and used tokens
   */
  async cleanupExpiredTokens(): Promise<number> {
    const result = await this.linkTokenRepository.delete([
      { isUsed: true },
      { expiresAt: LessThan(new Date()) },
    ]);
    return result.affected || 0;
  }

  /**
   * Delete tokens by PSID
   */
  async deleteByPsid(psid: string): Promise<void> {
    await this.linkTokenRepository.delete({ psid });
  }
}
