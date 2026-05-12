import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { GoalJarsRepository, GoalJarSummary } from './goal-jars.repository';
import {
  CreateGoalJarDto,
  GoalJarMoveDto,
  GoalJarQueryDto,
  GoalJarTransactionQueryDto,
  UpdateGoalJarDto,
} from './dto/goal-jars.dto';
import {
  GoalJar,
  GoalJarStatus,
  GoalJarTransaction,
  GoalJarTransactionType,
} from './entities';

@Injectable()
export class GoalJarsService {
  constructor(private readonly goalJarsRepository: GoalJarsRepository) {}

  async getSummary(userId: number): Promise<GoalJarSummary> {
    return this.goalJarsRepository.getSummary(userId);
  }

  async getJars(userId: number, query: GoalJarQueryDto): Promise<{
    jars: GoalJar[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    summary: GoalJarSummary;
  }> {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const [{ jars, total }, summary] = await Promise.all([
      this.goalJarsRepository.findAll(userId, {
        status: query.status,
        page,
        limit,
      }),
      this.getSummary(userId),
    ]);

    return {
      jars,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      summary,
    };
  }

  async createJar(userId: number, dto: CreateGoalJarDto): Promise<GoalJar> {
    return this.goalJarsRepository.create(userId, dto);
  }

  async getJar(userId: number, jarId: number): Promise<GoalJar> {
    const jar = await this.goalJarsRepository.findById(userId, jarId);
    if (!jar) {
      throw new NotFoundException('Goal jar not found');
    }
    return jar;
  }

  async updateJar(userId: number, jarId: number, dto: UpdateGoalJarDto): Promise<GoalJar> {
    const jar = await this.getJar(userId, jarId);
    if (jar.status === GoalJarStatus.ARCHIVED) {
      throw new BadRequestException('Archived jar cannot be updated');
    }
    if (dto.targetAmount !== undefined && dto.targetAmount < jar.currentAmount) {
      throw new BadRequestException('Target amount cannot be lower than current jar amount');
    }
    return this.goalJarsRepository.update(jar, dto);
  }

  async deposit(userId: number, jarId: number, dto: GoalJarMoveDto): Promise<{
    jar: GoalJar;
    transaction: GoalJarTransaction;
    summary: GoalJarSummary;
  }> {
    return this.goalJarsRepository.manager.transaction(async (manager) => {
      const totalBalance = await this.goalJarsRepository.lockUser(userId, manager);
      const jar = await this.goalJarsRepository.lockJar(userId, jarId, manager);
      if (!jar) {
        throw new NotFoundException('Goal jar not found');
      }
      if (jar.status === GoalJarStatus.ARCHIVED) {
        throw new BadRequestException('Archived jar cannot receive hạt gạo');
      }

      const reservedInJars = await this.goalJarsRepository.getReservedInJars(userId, manager);
      const availableBalance = totalBalance - reservedInJars;
      if (availableBalance < dto.amount) {
        throw new BadRequestException(
          `Số hạt gạo có thể gom không đủ. Bạn có ${availableBalance} hạt gạo khả dụng, cần ${dto.amount}`,
        );
      }
      if (jar.currentAmount + dto.amount > jar.targetAmount) {
        throw new BadRequestException('Số hạt gạo gom vào vượt mục tiêu của hũ');
      }

      jar.currentAmount += dto.amount;
      if (jar.currentAmount >= jar.targetAmount) {
        jar.status = GoalJarStatus.COMPLETED;
        jar.completedAt = new Date();
      }

      const savedJar = await this.goalJarsRepository.saveJar(jar, manager);
      const transaction = await this.goalJarsRepository.createTransaction(
        savedJar,
        GoalJarTransactionType.DEPOSIT,
        dto.amount,
        dto.description,
        manager,
      );
      const summary = await this.goalJarsRepository.getSummary(userId, manager);

      return { jar: savedJar, transaction, summary };
    });
  }

  async withdraw(userId: number, jarId: number, dto: GoalJarMoveDto): Promise<{
    jar: GoalJar;
    transaction: GoalJarTransaction;
    summary: GoalJarSummary;
  }> {
    return this.goalJarsRepository.manager.transaction(async (manager) => {
      await this.goalJarsRepository.lockUser(userId, manager);
      const jar = await this.goalJarsRepository.lockJar(userId, jarId, manager);
      if (!jar) {
        throw new NotFoundException('Goal jar not found');
      }
      if (jar.status === GoalJarStatus.ARCHIVED) {
        throw new BadRequestException('Archived jar cannot be changed');
      }
      if (jar.currentAmount < dto.amount) {
        throw new BadRequestException('Số hạt gạo trong hũ không đủ để rút');
      }

      jar.currentAmount -= dto.amount;
      if (jar.status === GoalJarStatus.COMPLETED && jar.currentAmount < jar.targetAmount) {
        jar.status = GoalJarStatus.ACTIVE;
        jar.completedAt = null;
      }

      const savedJar = await this.goalJarsRepository.saveJar(jar, manager);
      const transaction = await this.goalJarsRepository.createTransaction(
        savedJar,
        GoalJarTransactionType.WITHDRAW,
        dto.amount,
        dto.description,
        manager,
      );
      const summary = await this.goalJarsRepository.getSummary(userId, manager);

      return { jar: savedJar, transaction, summary };
    });
  }

  async archive(userId: number, jarId: number): Promise<GoalJar> {
    const jar = await this.getJar(userId, jarId);
    if (jar.currentAmount > 0) {
      throw new BadRequestException('Vui lòng rút hết hạt gạo khỏi hũ trước khi lưu trữ');
    }
    jar.status = GoalJarStatus.ARCHIVED;
    jar.archivedAt = new Date();
    return this.goalJarsRepository.update(jar, {});
  }

  async getTransactions(
    userId: number,
    jarId: number,
    query: GoalJarTransactionQueryDto,
  ): Promise<{ transactions: GoalJarTransaction[]; total: number; page: number; limit: number; totalPages: number }> {
    await this.getJar(userId, jarId);
    const page = query.page || 1;
    const limit = query.limit || 20;
    const { transactions, total } = await this.goalJarsRepository.findTransactions(userId, jarId, {
      type: query.type,
      page,
      limit,
    });

    return {
      transactions,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }
}
