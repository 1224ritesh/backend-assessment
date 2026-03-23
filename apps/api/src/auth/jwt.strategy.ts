import { Injectable, UnauthorizedException, Inject } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service.js';
import { PrismaClient } from '../generated/prisma/client.js';
import type { AuthenticatedUser } from './current-user.decorator.js';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    @Inject(PrismaService) private prisma: PrismaClient,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.getOrThrow<string>('JWT_SECRET'),
    });
  }

  async validate(payload: {
    sub: string;
    email: string;
    role: string;
    sid: string;
    jti: string;
    exp: number;
  }): Promise<AuthenticatedUser> {
    const [revoked, session] = await Promise.all([
      this.prisma.blacklistedToken.findUnique({
        where: { jti: payload.jti },
      }),
      this.prisma.authSession.findUnique({
        where: { id: payload.sid },
        select: {
          userId: true,
          revokedAt: true,
          expiresAt: true,
          user: {
            select: {
              id: true,
              email: true,
              name: true,
              role: true,
              country: true,
            },
          },
        },
      }),
    ]);
    if (revoked) throw new UnauthorizedException('Token has been revoked');
    if (!session || session.userId !== payload.sub || session.revokedAt) {
      throw new UnauthorizedException('Session has been revoked');
    }
    if (session.expiresAt <= new Date()) {
      throw new UnauthorizedException('Session has expired');
    }
    if (!session.user) {
      throw new UnauthorizedException('User no longer exists');
    }

    return {
      id: session.user.id,
      email: session.user.email,
      name: session.user.name,
      role: session.user.role,
      country: session.user.country,
      sessionId: payload.sid,
      jti: payload.jti,
      exp: payload.exp,
    };
  }
}
