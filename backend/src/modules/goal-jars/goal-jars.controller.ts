import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { CurrentUser } from '@modules/auth/decorators/current-user.decorator';
import { User } from '@modules/users/entities/user.entity';
import { GoalJarsService } from './goal-jars.service';
import {
  CreateGoalJarDto,
  GoalJarMoveDto,
  GoalJarQueryDto,
  GoalJarTransactionQueryDto,
  UpdateGoalJarDto,
} from './dto/goal-jars.dto';
import { Idempotent } from '@common/interceptors';

@Controller('goal-jars')
@UseGuards(JwtAuthGuard)
export class GoalJarsController {
  constructor(private readonly goalJarsService: GoalJarsService) {}

  @Get()
  getJars(@CurrentUser() user: User, @Query() query: GoalJarQueryDto) {
    return this.goalJarsService.getJars(user.userId, query);
  }

  @Get('summary')
  getSummary(@CurrentUser() user: User) {
    return this.goalJarsService.getSummary(user.userId);
  }

  @Post()
  createJar(@CurrentUser() user: User, @Body() dto: CreateGoalJarDto) {
    return this.goalJarsService.createJar(user.userId, dto);
  }

  @Get(':id')
  getJar(@CurrentUser() user: User, @Param('id') id: string) {
    return this.goalJarsService.getJar(user.userId, Number(id));
  }

  @Patch(':id')
  updateJar(
    @CurrentUser() user: User,
    @Param('id') id: string,
    @Body() dto: UpdateGoalJarDto,
  ) {
    return this.goalJarsService.updateJar(user.userId, Number(id), dto);
  }

  @Post(':id/deposit')
  @Idempotent(3600)
  deposit(
    @CurrentUser() user: User,
    @Param('id') id: string,
    @Body() dto: GoalJarMoveDto,
  ) {
    return this.goalJarsService.deposit(user.userId, Number(id), dto);
  }

  @Post(':id/withdraw')
  @Idempotent(3600)
  withdraw(
    @CurrentUser() user: User,
    @Param('id') id: string,
    @Body() dto: GoalJarMoveDto,
  ) {
    return this.goalJarsService.withdraw(user.userId, Number(id), dto);
  }

  @Post(':id/archive')
  archive(@CurrentUser() user: User, @Param('id') id: string) {
    return this.goalJarsService.archive(user.userId, Number(id));
  }

  @Get(':id/transactions')
  getTransactions(
    @CurrentUser() user: User,
    @Param('id') id: string,
    @Query() query: GoalJarTransactionQueryDto,
  ) {
    return this.goalJarsService.getTransactions(user.userId, Number(id), query);
  }
}
