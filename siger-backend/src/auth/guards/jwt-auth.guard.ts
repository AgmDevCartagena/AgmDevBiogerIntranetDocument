import {
  CanActivate,
  ExecutionContext,
  Injectable,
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
    if (!token) throw new UnauthorizedException();

    const payload = this.jwtService.verify(token);
    if (!payload?.sub) throw new UnauthorizedException();

    if (payload.jti) {
      const blacklisted = await this.redisService.isAccessTokenBlacklisted(
        payload.jti,
      );
      if (blacklisted) throw new UnauthorizedException();
    }

    const user = await this.usersService.user({ id: payload.sub });
    if (!user || !user.isActive) throw new UnauthorizedException();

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
