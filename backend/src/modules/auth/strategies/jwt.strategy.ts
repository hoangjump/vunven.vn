import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { AuthService } from '../auth.service';
import { JwtPayload } from '@common/interfaces';

/**
 * JWT Strategy for Passport
 * Validates JWT tokens and extracts user from payload
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  private readonly logger = new Logger(JwtStrategy.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly authService: AuthService,
  ) {
    const secret = configService.get<string>('JWT_SECRET');
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: secret,
    });
    this.logger.log(
      `JwtStrategy initialized (secret ${secret ? 'present' : 'MISSING'})`,
    );
  }

  /**
   * Validate JWT payload and return user
   * @param payload - JWT payload
   * @returns User entity
   */
  async validate(payload: JwtPayload) {
    this.logger.debug(`JwtStrategy.validate called for user ${payload.sub}`);

    if (payload.type !== 'access') {
      this.logger.warn(`Invalid token type: ${payload.type}`);
      throw new UnauthorizedException('Invalid token type');
    }

    const user = await this.authService.validateUser(payload);
    this.logger.debug(
      `User validation result: ${user ? 'found' : 'NOT FOUND'}`,
    );

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    return user;
  }
}
