import { Injectable, UnauthorizedException, Inject } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import type { StringValue } from 'ms';
import * as argon2 from 'argon2';
import { PrismaService } from '../prisma/prisma.service.js';
import { PrismaClient } from '../generated/prisma/client.js';

@Injectable()
export class AuthService {
  constructor(
    @Inject(PrismaService) private prisma: PrismaClient,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  // ─── Token Helpers ────────────────────────────────────────────────────────────

  private async generateTokens(userId: string, email: string, role: string, sessionId: string) {
    const jti = randomUUID();
    const payload = { sub: userId, email, role, jti, sid: sessionId };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload),
      this.jwtService.signAsync(
        { sub: userId, email, role, sid: sessionId, jti: randomUUID() },
        {
          secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
          expiresIn: this.configService.get<string>('JWT_REFRESH_EXPIRES_IN', '7d') as StringValue,
        },
      ),
    ]);

    const decodedRefreshToken = this.jwtService.decode(refreshToken);
    if (!decodedRefreshToken?.exp) {
      throw new UnauthorizedException('Failed to issue refresh token');
    }

    return {
      accessToken,
      refreshToken,
      refreshTokenExpiresAt: new Date(decodedRefreshToken.exp * 1000),
    };
  }

  private async createAuthSession(
    userId: string,
    sessionId: string,
    refreshToken: string,
    expiresAt: Date,
  ) {
    const hashed = await argon2.hash(refreshToken);
    await this.prisma.authSession.create({
      data: { id: sessionId, userId, hashedRefreshToken: hashed, expiresAt },
    });
  }

  private async rotateAuthSession(sessionId: string, refreshToken: string, expiresAt: Date) {
    const hashed = await argon2.hash(refreshToken);
    await this.prisma.authSession.update({
      where: { id: sessionId },
      data: {
        hashedRefreshToken: hashed,
        expiresAt,
        revokedAt: null,
        lastUsedAt: new Date(),
      },
    });
  }

  // ─── Auth Methods ─────────────────────────────────────────────────────────────

  async login(email: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const valid = await argon2.verify(user.password, password);
    if (!valid) throw new UnauthorizedException('Invalid credentials');

    const sessionId = randomUUID();
    const tokens = await this.generateTokens(user.id, user.email, user.role, sessionId);
    await this.createAuthSession(
      user.id,
      sessionId,
      tokens.refreshToken,
      tokens.refreshTokenExpiresAt,
    );

    return { ...tokens, user };
  }

  async refreshTokens(incomingRefreshToken: string) {
    // Verify the token signature and expiry
    let payload: { sub: string; email: string; role: string; sid: string };
    try {
      payload = await this.jwtService.verifyAsync<{
        sub: string;
        email: string;
        role: string;
        sid: string;
      }>(incomingRefreshToken, {
        secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const session = await this.prisma.authSession.findUnique({
      where: { id: payload.sid },
      include: { user: true },
    });

    if (!session || session.userId !== payload.sub || session.revokedAt) {
      throw new UnauthorizedException('Access denied');
    }

    if (session.expiresAt <= new Date()) {
      throw new UnauthorizedException('Refresh session expired');
    }

    // Verify the stored hash matches the incoming token (rotation guard)
    const tokenMatch = await argon2.verify(session.hashedRefreshToken, incomingRefreshToken);
    if (!tokenMatch) throw new UnauthorizedException('Refresh token mismatch');

    // Rotate: issue new tokens and store new hash
    const tokens = await this.generateTokens(
      session.user.id,
      session.user.email,
      session.user.role,
      session.id,
    );
    await this.rotateAuthSession(session.id, tokens.refreshToken, tokens.refreshTokenExpiresAt);

    return { ...tokens, user: session.user };
  }

  async logout(userId: string, sessionId: string, jti: string, exp: number) {
    await Promise.all([
      this.prisma.authSession.updateMany({
        where: { id: sessionId, userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
      // Blacklist the access token until it naturally expires
      this.prisma.blacklistedToken.create({
        data: { jti, expiresAt: new Date(exp * 1000) },
      }),
      // Prune expired blacklist entries (best-effort, non-blocking failure ok)
      this.prisma.blacklistedToken
        .deleteMany({ where: { expiresAt: { lt: new Date() } } })
        .catch(() => undefined),
    ]);
    return true;
  }

  async findById(id: string) {
    return this.prisma.user.findUnique({ where: { id } });
  }

  async findAll() {
    return this.prisma.user.findMany({ orderBy: { name: 'asc' } });
  }
}
