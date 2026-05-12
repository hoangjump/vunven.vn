import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { BrandContextService } from '@common/brand';
import {
  GoalJar,
  GoalJarStatus,
  GoalJarTransaction,
  GoalJarTransactionType,
} from './entities';
import { CreateGoalJarDto, UpdateGoalJarDto } from './dto/goal-jars.dto';

export interface GoalJarSummary {
  totalBalance: number;
  reservedInJars: number;
  availableBalance: number;
  activeJarCount: number;
  completedJarCount: number;
}

@Injectable()
export class GoalJarsRepository {
  constructor(
    @InjectRepository(GoalJar)
    private readonly jarRepo: Repository<GoalJar>,
    @InjectRepository(GoalJarTransaction)
    private readonly transactionRepo: Repository<GoalJarTransaction>,
    private readonly dataSource: DataSource,
    private readonly brandContext: BrandContextService,
  ) {}

  get manager(): DataSource {
    return this.dataSource;
  }

  async getSummary(userId: number, manager?: EntityManager): Promise<GoalJarSummary> {
    const runner = manager || this.dataSource.manager;
    const brand = this.brandContext.brandId;

    const [balanceRows, reservedRows, countRows] = await Promise.all([
      runner.query(`SELECT coin_balance FROM users WHERE user_id = $1`, [userId]),
      runner.query(
        `SELECT COALESCE(SUM(current_amount), 0) AS reserved
         FROM goal_jars
         WHERE user_id = $1 AND brand = $2 AND status IN ('active', 'completed')`,
        [userId, brand],
      ),
      runner.query(
        `SELECT
           COUNT(*) FILTER (WHERE status = 'active') AS active_count,
           COUNT(*) FILTER (WHERE status = 'completed') AS completed_count
         FROM goal_jars
         WHERE user_id = $1 AND brand = $2`,
        [userId, brand],
      ),
    ]);

    const totalBalance = Number(balanceRows?.[0]?.coin_balance) || 0;
    const reservedInJars = Number(reservedRows?.[0]?.reserved) || 0;

    return {
      totalBalance,
      reservedInJars,
      availableBalance: Math.max(0, totalBalance - reservedInJars),
      activeJarCount: Number(countRows?.[0]?.active_count) || 0,
      completedJarCount: Number(countRows?.[0]?.completed_count) || 0,
    };
  }

  async findAll(
    userId: number,
    options: { status?: GoalJarStatus; page?: number; limit?: number } = {},
  ): Promise<{ jars: GoalJar[]; total: number }> {
    const page = options.page || 1;
    const limit = options.limit || 20;
    const query = this.jarRepo
      .createQueryBuilder('jar')
      .where('jar.user_id = :userId', { userId })
      .andWhere('jar.brand = :brand', { brand: this.brandContext.brandId })
      .orderBy('jar.sort_order', 'ASC')
      .addOrderBy('jar.created_at', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (options.status) {
      query.andWhere('jar.status = :status', { status: options.status });
    }

    const [jars, total] = await query.getManyAndCount();
    return { jars, total };
  }

  async findById(userId: number, jarId: number): Promise<GoalJar | null> {
    return this.jarRepo.findOne({
      where: { id: jarId, userId, brand: this.brandContext.brandId },
    });
  }

  async create(userId: number, dto: CreateGoalJarDto): Promise<GoalJar> {
    const jar = this.jarRepo.create({
      userId,
      brand: this.brandContext.brandId,
      sourceApp: this.brandContext.sourceApp,
      name: dto.name,
      description: dto.description || null,
      icon: dto.icon || null,
      color: dto.color || null,
      targetAmount: dto.targetAmount,
      dueDate: dto.dueDate || null,
      metadata: dto.metadata || {},
    });

    return this.jarRepo.save(jar);
  }

  async update(jar: GoalJar, dto: UpdateGoalJarDto): Promise<GoalJar> {
    Object.assign(jar, {
      ...dto,
      description: dto.description === undefined ? jar.description : dto.description || null,
      icon: dto.icon === undefined ? jar.icon : dto.icon || null,
      color: dto.color === undefined ? jar.color : dto.color || null,
      dueDate: dto.dueDate === undefined ? jar.dueDate : dto.dueDate || null,
      metadata: dto.metadata === undefined ? jar.metadata : dto.metadata,
    });

    return this.jarRepo.save(jar);
  }

  async lockUser(userId: number, manager: EntityManager): Promise<number> {
    const rows = await manager.query(
      `SELECT coin_balance FROM users WHERE user_id = $1 FOR UPDATE`,
      [userId],
    );
    return Number(rows?.[0]?.coin_balance) || 0;
  }

  async lockJar(userId: number, jarId: number, manager: EntityManager): Promise<GoalJar | null> {
    return manager
      .createQueryBuilder(GoalJar, 'jar')
      .setLock('pessimistic_write')
      .where('jar.id = :jarId', { jarId })
      .andWhere('jar.user_id = :userId', { userId })
      .andWhere('jar.brand = :brand', { brand: this.brandContext.brandId })
      .getOne();
  }

  async getReservedInJars(userId: number, manager: EntityManager): Promise<number> {
    const rows = await manager.query(
      `SELECT COALESCE(SUM(current_amount), 0) AS reserved
       FROM goal_jars
       WHERE user_id = $1 AND brand = $2 AND status IN ('active', 'completed')`,
      [userId, this.brandContext.brandId],
    );
    return Number(rows?.[0]?.reserved) || 0;
  }

  async saveJar(jar: GoalJar, manager: EntityManager): Promise<GoalJar> {
    return manager.save(GoalJar, jar);
  }

  async createTransaction(
    jar: GoalJar,
    type: GoalJarTransactionType,
    amount: number,
    description: string | undefined,
    manager: EntityManager,
  ): Promise<GoalJarTransaction> {
    const transaction = this.transactionRepo.create({
      jarId: jar.id,
      userId: jar.userId,
      brand: this.brandContext.brandId,
      sourceApp: this.brandContext.sourceApp,
      type,
      amount,
      jarBalanceAfter: jar.currentAmount,
      description: description || null,
      metadata: {},
    });

    return manager.save(GoalJarTransaction, transaction);
  }

  async findTransactions(
    userId: number,
    jarId: number,
    options: { type?: GoalJarTransactionType; page?: number; limit?: number } = {},
  ): Promise<{ transactions: GoalJarTransaction[]; total: number }> {
    const page = options.page || 1;
    const limit = options.limit || 20;
    const query = this.transactionRepo
      .createQueryBuilder('tx')
      .where('tx.user_id = :userId', { userId })
      .andWhere('tx.jar_id = :jarId', { jarId })
      .andWhere('tx.brand = :brand', { brand: this.brandContext.brandId })
      .orderBy('tx.created_at', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (options.type) {
      query.andWhere('tx.type = :type', { type: options.type });
    }

    const [transactions, total] = await query.getManyAndCount();
    return { transactions, total };
  }
}
