import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GoalJarsController } from './goal-jars.controller';
import { GoalJarsService } from './goal-jars.service';
import { GoalJarsRepository } from './goal-jars.repository';
import { GoalJar, GoalJarTransaction } from './entities';

@Module({
  imports: [TypeOrmModule.forFeature([GoalJar, GoalJarTransaction])],
  controllers: [GoalJarsController],
  providers: [GoalJarsService, GoalJarsRepository],
  exports: [GoalJarsService, GoalJarsRepository],
})
export class GoalJarsModule {}
