import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { AdminStaffController } from './admin-staff.controller';
import { PublicUsersController } from './public-users.controller';
import { UsersRepository } from './users.repository';
import { User } from './entities/user.entity';
import { StaffPermission } from './entities/staff-permission.entity';
import { AuthModule } from '@modules/auth/auth.module';
import { PlatformConfigModule } from '@modules/platform-config/platform-config.module';
import { ModerationModule } from '@modules/moderation/moderation.module';

/**
 * Users Module
 * Provides user management services
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([User, StaffPermission]),
    forwardRef(() => AuthModule),
    PlatformConfigModule,
    ModerationModule,
  ],
  controllers: [UsersController, AdminStaffController, PublicUsersController],
  providers: [UsersService, UsersRepository],
  exports: [UsersService, UsersRepository],
})
export class UsersModule {}
