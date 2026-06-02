import { Injectable, UnauthorizedException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { compare } from 'bcryptjs';
import { JwtService } from './jwt/jwt.service';
import { UsersService } from 'src/users/users.service';
import { RedisService } from 'src/redis/redis.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly usersService: UsersService,
    private readonly redisService: RedisService,
  ) { }

  private getAccessTtlSeconds() {
    const value = Number(process.env.JWT_ACCESS_EXPIRES_IN);
    return Number.isFinite(value) ? value : 900;
  }

  private getRefreshTtlSeconds() {
    const value = Number(process.env.JWT_REFRESH_EXPIRES_IN);
    return Number.isFinite(value) ? value : 604800;
  }

  async login(email: string, password: string) {
    const user = await this.usersService.user({ email });
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const passwordOk = await compare(password, user.passwordHash);
    if (!passwordOk) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const accessToken = this.jwtService.sign(
      { sub: user.id, role: user.role, jti: randomUUID() },
      this.getAccessTtlSeconds(),
    );

    const refreshToken = randomUUID();
    await this.redisService.setRefreshToken(
      user.id,
      refreshToken,
      this.getRefreshTtlSeconds(),
    );

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };
  }

  async loginWithUser(name: string, password: string) {
    const user = await this.usersService.findByName(name);
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const passwordOk = await compare(password, user.passwordHash);
    if (!passwordOk) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const accessToken = this.jwtService.sign(
      { sub: user.id, role: user.role, jti: randomUUID() },
      this.getAccessTtlSeconds(),
    );

    const refreshToken = randomUUID();
    await this.redisService.setRefreshToken(
      user.id,
      refreshToken,
      this.getRefreshTtlSeconds(),
    );

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };
  }

  async refresh(refreshToken: string) {
    const userId =
      await this.redisService.getUserIdByRefreshToken(refreshToken);
    if (!userId) throw new UnauthorizedException();

    const activeToken = await this.redisService.getRefreshToken(userId);
    if (activeToken !== refreshToken) throw new UnauthorizedException();

    const user = await this.usersService.user({ id: userId });
    if (!user || !user.isActive) {
      throw new UnauthorizedException();
    }

    const nextRefreshToken = randomUUID();
    await this.redisService.rotateRefreshToken(
      user.id,
      refreshToken,
      nextRefreshToken,
      this.getRefreshTtlSeconds(),
    );

    const accessToken = this.jwtService.sign(
      { sub: user.id, role: user.role, jti: randomUUID() },
      this.getAccessTtlSeconds(),
    );

    return {
      accessToken,
      refreshToken: nextRefreshToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };
  }

  async logout(userId: string, accessToken?: string, refreshToken?: string) {
    if (refreshToken) {
      await this.redisService.deleteRefreshToken(userId, refreshToken);
    } else {
      await this.redisService.deleteRefreshToken(userId);
    }

    if (!accessToken) return;

    const payload = this.jwtService.decode(accessToken);
    if (!payload?.exp || !payload.jti) return;

    const ttlSeconds = payload.exp - Math.floor(Date.now() / 1000);
    await this.redisService.blacklistAccessToken(payload.jti, ttlSeconds);
  }

  async getProfile(userId: string) {
    const user = await this.usersService.user({ id: userId });
    if (!user || !user.isActive) {
      throw new UnauthorizedException();
    }
    const { passwordHash, ...result } = user;
    return result;
  }
}
