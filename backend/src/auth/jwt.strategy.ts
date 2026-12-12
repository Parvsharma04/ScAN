import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AppConfigService } from '../config/config.service';
import { PrismaService } from '../database/prisma.service';

interface JwtPayload {
  sub: string;
}

export interface AuthUser {
  id: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: AppConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.jwtSecret,
    });
  }

  /** Rejects tokens for accounts that were deleted after the token was issued. */
  async validate(payload: JwtPayload): Promise<AuthUser> {
    const exists = await this.prisma.user.count({ where: { id: payload.sub } });
    if (!exists)
      throw new UnauthorizedException(
        'Your session has ended. Please sign in again.',
      );
    return { id: payload.sub };
  }
}
