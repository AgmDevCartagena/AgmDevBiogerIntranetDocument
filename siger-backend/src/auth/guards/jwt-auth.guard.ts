import {
  CanActivate,
  ExecutionContext,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { JwtService } from '../jwt/jwt.service';
import { UsersService } from 'src/users/users.service';
import { RedisService } from 'src/redis/redis.service';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  private readonly logger = new Logger(JwtAuthGuard.name);

  constructor(
    private readonly reflector: Reflector,
    private readonly jwtService: JwtService,
    private readonly usersService: UsersService,
    private readonly redisService: RedisService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<Request>();
    const token = this.extractToken(request);
    if (!token) {
      this.logger.warn('No token found in request');
      throw new UnauthorizedException();
    }

    const payload = this.jwtService.verify(token);
    if (!payload?.sub) {
      this.logger.warn('Invalid token payload', payload);
      throw new UnauthorizedException();
    }

    this.logger.debug(`Token valid for user ${payload.sub}, role: ${payload.role}`);

    if (payload.jti) {
      try {
        const blacklisted = await this.redisService.isAccessTokenBlacklisted(
          payload.jti,
        );
        if (blacklisted) throw new UnauthorizedException();
      } catch (error) {
        this.logger.warn(
          `Redis blacklist check failed for jti ${payload.jti}, continuing anyway: ${error.message}`,
        );
      }
    }

    const user = await this.usersService.user({ id: payload.sub });
    if (!user) {
      this.logger.warn(`User ${payload.sub} not found`);
      throw new UnauthorizedException();
    }
    if (!user.isActive) {
      this.logger.warn(`User ${payload.sub} is inactive`);
      throw new UnauthorizedException();
    }

    this.logger.debug(`User ${user.email} (${user.role}) authenticated successfully`);

    const { passwordHash, ...safeUser } = user;
    (request as any).user = safeUser;

    return true;
  }

  private extractToken(request: Request): string | null {
    // Prefer HttpOnly cookie, fall back to Authorization header
    const cookieToken = (request as any).cookies?.access_token as
      | string
      | undefined;
    if (cookieToken) return cookieToken;

    const header = request.headers.authorization;
    if (!header?.startsWith('Bearer ')) return null;
    return header.slice(7);
  }
}
