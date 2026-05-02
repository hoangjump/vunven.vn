import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FacebookAuth } from './entities/facebook-auth.entity';

/**
 * Facebook Auth Repository
 * Database operations for Facebook authentication
 */
@Injectable()
export class FacebookAuthRepository {
  constructor(
    @InjectRepository(FacebookAuth)
    private readonly facebookAuthRepository: Repository<FacebookAuth>,
  ) {}

  /**
   * Find Facebook auth by Facebook ID
   */
  async findByFacebookId(facebookId: string): Promise<FacebookAuth | null> {
    return this.facebookAuthRepository.findOne({
      where: { facebookId },
      relations: ['user'],
    });
  }

  /**
   * Find Facebook auth by user ID
   */
  async findByUserId(userId: number): Promise<FacebookAuth | null> {
    return this.facebookAuthRepository.findOne({
      where: { userId },
    });
  }

  /**
   * Create new Facebook auth record
   */
  async create(data: Partial<FacebookAuth>): Promise<FacebookAuth> {
    const facebookAuth = this.facebookAuthRepository.create(data);
    return this.facebookAuthRepository.save(facebookAuth);
  }

  /**
   * Update Facebook auth record
   */
  async update(
    id: number,
    data: Partial<FacebookAuth>,
  ): Promise<FacebookAuth | null> {
    await this.facebookAuthRepository.update(id, data);
    return this.facebookAuthRepository.findOne({ where: { id } });
  }

  /**
   * Delete Facebook auth by user ID
   */
  async deleteByUserId(userId: number): Promise<void> {
    await this.facebookAuthRepository.delete({ userId });
  }
}
