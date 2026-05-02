import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';

/**
 * Users Repository
 * Custom repository for user-related database operations
 */
@Injectable()
export class UsersRepository {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  /**
   * Create a new user
   */
  async create(userData: Partial<User>): Promise<User> {
    const user = this.userRepository.create(userData);
    return this.userRepository.save(user);
  }

  /**
   * Find user by ID
   */
  async findById(userId: number): Promise<User | null> {
    return this.userRepository.findOne({ where: { userId } });
  }

  /**
   * Find user by email
   */
  async findByEmail(email: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { email } });
  }

  /**
   * Find user by referral code
   */
  async findByReferralCode(referralCode: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { referralCode } });
  }

  /**
   * Update user
   */
  async update(
    userId: number,
    updateData: Partial<User>,
  ): Promise<User | null> {
    await this.userRepository.update(userId, updateData);
    return this.findById(userId);
  }

  /**
   * Update user balance
   */
  async updateBalance(userId: number, amount: number): Promise<void> {
    await this.userRepository
      .createQueryBuilder()
      .update(User)
      .set({ balance: () => `balance + ${amount}` })
      .where('user_id = :userId', { userId })
      .execute();
  }

  /**
   * Find users referred by a user
   */
  async findReferrals(referrerId: number): Promise<User[]> {
    return this.userRepository.find({
      where: { referredBy: referrerId },
      select: ['userId', 'email', 'fullName', 'createdAt'],
    });
  }

  /**
   * Count total users
   */
  async count(): Promise<number> {
    return this.userRepository.count();
  }

  /**
   * Find user by Google ID
   */
  async findByGoogleId(googleId: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { googleId } });
  }

  /**
   * Find user by Facebook ID
   */
  async findByFacebookId(facebookId: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { facebookId } });
  }

  /**
   * Find user by API token
   */
  async findByApiToken(apiToken: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { apiToken } });
  }

  /**
   * Find all users with pagination
   */
  async findAll(
    page: number,
    limit: number,
  ): Promise<{ users: User[]; total: number }> {
    const [users, total] = await this.userRepository.findAndCount({
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' },
    });

    return { users, total };
  }

  /**
   * Find all users with referralCode (for Shopee sync)
   * Returns array of {userId, referralCode}
   */
  async findAllWithReferralCode(): Promise<
    { userId: number; referralCode: string }[]
  > {
    const users = await this.userRepository.find({
      where: {
        referralCode:
          this.userRepository.manager.connection.driver.options.type ===
          'postgres'
            ? undefined // Will use raw query below
            : undefined,
      },
      select: ['userId', 'referralCode'],
    });

    // Filter out users without referralCode
    return users
      .filter((u) => u.referralCode && u.referralCode.trim() !== '')
      .map((u) => ({ userId: u.userId, referralCode: u.referralCode! }));
  }

  /**
   * Get top users by coinBalance (leaderboard)
   */
  async getLeaderboard(limit = 10): Promise<
    Array<{
      userId: number;
      fullName: string;
      avatar: string | null;
      rankCode: string;
      totalOrders: number;
      coinBalance: number;
    }>
  > {
    return this.userRepository
      .createQueryBuilder('u')
      .select([
        'u.userId',
        'u.fullName',
        'u.avatar',
        'u.rankCode',
        'u.totalOrders',
        'u.coinBalance',
      ])
      .where('u.coinBalance > 0')
      .andWhere('u.role = :role', { role: 'user' })
      .orderBy('u.coinBalance', 'DESC')
      .limit(limit)
      .getMany();
  }
}
