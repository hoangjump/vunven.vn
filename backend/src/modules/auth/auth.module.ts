import { Module, forwardRef } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { LoginHistoryController } from './login-history.controller';
import { SessionController } from './session.controller';
import { JwtStrategy } from './strategies/jwt.strategy';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { TurnstileService } from './turnstile.service';
import { LoginHistoryService } from './login-history.service';
import { SessionService } from './session.service';
import { UserLoginHistory } from './entities/user-login-history.entity';
import { UserSession } from './entities/user-session.entity';
import { UsersModule } from '@modules/users/users.module';
import { CoinsModule } from '@modules/coins/coins.module';
import { SecurityModule } from '@modules/security/security.module';

/**
 * Authentication Module
 * Provides authentication services and guards
 */
@Module({
  imports: [
    forwardRef(() => UsersModule),
    forwardRef(() => CoinsModule),
    forwardRef(() => SecurityModule),
    TypeOrmModule.forFeature([UserLoginHistory, UserSession]),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'),
        signOptions: {
          expiresIn: configService.get<string>('JWT_EXPIRES_IN', '7d'),
        },
      }),
    }),
  ],
  controllers: [AuthController, LoginHistoryController, SessionController],
  providers: [
    AuthService,
    JwtStrategy,
    JwtAuthGuard,
    TurnstileService,
    LoginHistoryService,
    SessionService,
  ],
  exports: [
    AuthService,
    JwtAuthGuard,
    TurnstileService,
    JwtModule,
    LoginHistoryService,
    SessionService,
  ],
})
export class AuthModule {}
