import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { FacebookAuth } from './entities/facebook-auth.entity';
import { FacebookAuthController } from './facebook-auth.controller';
import { FacebookAuthService } from './facebook-auth.service';
import { FacebookAuthRepository } from './facebook-auth.repository';
import { UsersModule } from '@modules/users/users.module';

/**
 * Facebook Auth Module
 * Handles Facebook OAuth authentication
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([FacebookAuth]),
    ConfigModule,
    forwardRef(() => UsersModule),
  ],
  controllers: [FacebookAuthController],
  providers: [FacebookAuthService, FacebookAuthRepository],
  exports: [FacebookAuthService, FacebookAuthRepository],
})
export class FacebookAuthModule {}
