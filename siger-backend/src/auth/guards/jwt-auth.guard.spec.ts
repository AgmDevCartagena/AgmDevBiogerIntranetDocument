import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtAuthGuard } from './jwt-auth.guard';
import { JwtService } from '../jwt/jwt.service';
import { UsersService } from 'src/users/users.service';
import { RedisService } from 'src/redis/redis.service';

const mockJwtService = {
  verify: jest.fn(),
};

const mockUsersService = {
  user: jest.fn(),
};

const mockRedisService = {
  isAccessTokenBlacklisted: jest.fn(),
};

const mockReflector = {
  getAllAndOverride: jest.fn(),
};

const createMockContext = (
  cookies: Record<string, string> = {},
  headers: Record<string, string> = {},
): ExecutionContext => {
  const request = {
    cookies,
    headers,
    user: undefined as any,
  };
  return {
    switchToHttp: () => ({
      getRequest: () => request,
    }),
    getHandler: () => jest.fn(),
    getClass: () => jest.fn(),
  } as unknown as ExecutionContext;
};

describe('JwtAuthGuard', () => {
  let guard: JwtAuthGuard;

  beforeEach(() => {
    guard = new JwtAuthGuard(
      mockReflector as unknown as Reflector,
      mockJwtService as any,
      mockUsersService as any,
      mockRedisService as any,
    );
    jest.clearAllMocks();
  });

  it('should allow access to public endpoints', async () => {
    mockReflector.getAllAndOverride.mockReturnValue(true);

    const context = createMockContext();
    const result = await guard.canActivate(context);

    expect(result).toBe(true);
  });

  it('should throw UnauthorizedException if no token', async () => {
    mockReflector.getAllAndOverride.mockReturnValue(false);

    const context = createMockContext();

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('should extract token from cookie', async () => {
    mockReflector.getAllAndOverride.mockReturnValue(false);
    mockJwtService.verify.mockReturnValue({
      sub: 'user-1',
      role: 'ADMIN',
      jti: 'jti-1',
    });
    mockRedisService.isAccessTokenBlacklisted.mockResolvedValue(false);
    mockUsersService.user.mockResolvedValue({
      id: 'user-1',
      role: 'ADMIN',
      isActive: true,
      passwordHash: 'hash',
    });

    const context = createMockContext({ access_token: 'valid-token' });
    const result = await guard.canActivate(context);

    expect(result).toBe(true);
    expect(mockJwtService.verify).toHaveBeenCalledWith('valid-token');
  });

  it('should extract token from Authorization header as fallback', async () => {
    mockReflector.getAllAndOverride.mockReturnValue(false);
    mockJwtService.verify.mockReturnValue({
      sub: 'user-1',
      role: 'ADMIN',
      jti: 'jti-1',
    });
    mockRedisService.isAccessTokenBlacklisted.mockResolvedValue(false);
    mockUsersService.user.mockResolvedValue({
      id: 'user-1',
      role: 'ADMIN',
      isActive: true,
      passwordHash: 'hash',
    });

    const context = createMockContext(
      {},
      { authorization: 'Bearer header-token' },
    );
    const result = await guard.canActivate(context);

    expect(result).toBe(true);
    expect(mockJwtService.verify).toHaveBeenCalledWith('header-token');
  });

  it('should throw if JWT verification fails', async () => {
    mockReflector.getAllAndOverride.mockReturnValue(false);
    mockJwtService.verify.mockReturnValue(null);

    const context = createMockContext({ access_token: 'invalid' });

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('should throw if token jti is blacklisted', async () => {
    mockReflector.getAllAndOverride.mockReturnValue(false);
    mockJwtService.verify.mockReturnValue({
      sub: 'user-1',
      role: 'ADMIN',
      jti: 'blacklisted-jti',
    });
    mockRedisService.isAccessTokenBlacklisted.mockResolvedValue(true);

    const context = createMockContext({ access_token: 'valid-token' });

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('should throw if user not found', async () => {
    mockReflector.getAllAndOverride.mockReturnValue(false);
    mockJwtService.verify.mockReturnValue({
      sub: 'user-1',
      role: 'ADMIN',
      jti: 'jti-1',
    });
    mockRedisService.isAccessTokenBlacklisted.mockResolvedValue(false);
    mockUsersService.user.mockResolvedValue(null);

    const context = createMockContext({ access_token: 'valid-token' });

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('should throw if user is inactive', async () => {
    mockReflector.getAllAndOverride.mockReturnValue(false);
    mockJwtService.verify.mockReturnValue({
      sub: 'user-1',
      role: 'ADMIN',
      jti: 'jti-1',
    });
    mockRedisService.isAccessTokenBlacklisted.mockResolvedValue(false);
    mockUsersService.user.mockResolvedValue({
      id: 'user-1',
      role: 'ADMIN',
      isActive: false,
      passwordHash: 'hash',
    });

    const context = createMockContext({ access_token: 'valid-token' });

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('should attach safe user (without passwordHash) to request', async () => {
    mockReflector.getAllAndOverride.mockReturnValue(false);
    mockJwtService.verify.mockReturnValue({
      sub: 'user-1',
      role: 'ADMIN',
      jti: 'jti-1',
    });
    mockRedisService.isAccessTokenBlacklisted.mockResolvedValue(false);
    mockUsersService.user.mockResolvedValue({
      id: 'user-1',
      role: 'ADMIN',
      email: 'admin@test.com',
      name: 'Admin',
      isActive: true,
      passwordHash: 'secret-hash',
    });

    const context = createMockContext({ access_token: 'valid-token' });
    await guard.canActivate(context);

    const request = context.switchToHttp().getRequest();
    expect(request.user).toBeDefined();
    expect(request.user).not.toHaveProperty('passwordHash');
    expect(request.user.id).toBe('user-1');
  });
});
