import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { JwtService } from './jwt/jwt.service';
import { UsersService } from 'src/users/users.service';
import { RedisService } from 'src/redis/redis.service';

const mockUser = {
  id: 'user-1',
  name: 'Admin',
  email: 'admin@test.com',
  passwordHash: '$2a$12$hashedpassword',
  role: 'ADMIN' as const,
  isActive: true,
  deletedAt: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const mockJwtService = {
  sign: jest.fn().mockReturnValue('signed-jwt-token'),
  verify: jest.fn(),
  decode: jest.fn(),
};

const mockUsersService = {
  user: jest.fn(),
};

const mockRedisService = {
  setRefreshToken: jest.fn(),
  getRefreshToken: jest.fn(),
  getUserIdByRefreshToken: jest.fn(),
  rotateRefreshToken: jest.fn(),
  deleteRefreshToken: jest.fn(),
  blacklistAccessToken: jest.fn(),
};

jest.mock('bcryptjs', () => ({
  compare: jest.fn(),
}));

import { compare } from 'bcryptjs';
const mockedCompare = compare as jest.MockedFunction<typeof compare>;

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: JwtService, useValue: mockJwtService },
        { provide: UsersService, useValue: mockUsersService },
        { provide: RedisService, useValue: mockRedisService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    jest.clearAllMocks();
  });

  describe('login', () => {
    it('should return tokens and user data on valid credentials', async () => {
      mockUsersService.user.mockResolvedValue(mockUser);
      mockedCompare.mockResolvedValue(true as never);

      const result = await service.login('admin@test.com', 'password123');

      expect(result.accessToken).toBe('signed-jwt-token');
      expect(result.refreshToken).toBeDefined();
      expect(result.user).toEqual({
        id: 'user-1',
        name: 'Admin',
        email: 'admin@test.com',
        role: 'ADMIN',
      });
      expect(mockRedisService.setRefreshToken).toHaveBeenCalledWith(
        'user-1',
        expect.any(String),
        expect.any(Number),
      );
    });

    it('should sign JWT with sub, role and jti', async () => {
      mockUsersService.user.mockResolvedValue(mockUser);
      mockedCompare.mockResolvedValue(true as never);

      await service.login('admin@test.com', 'password123');

      expect(mockJwtService.sign).toHaveBeenCalledWith(
        { sub: 'user-1', role: 'ADMIN', jti: expect.any(String) },
        expect.any(Number),
      );
    });

    it('should throw UnauthorizedException if user not found', async () => {
      mockUsersService.user.mockResolvedValue(null);

      await expect(
        service.login('unknown@test.com', 'password123'),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException if user is inactive', async () => {
      mockUsersService.user.mockResolvedValue({ ...mockUser, isActive: false });

      await expect(
        service.login('admin@test.com', 'password123'),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException on wrong password', async () => {
      mockUsersService.user.mockResolvedValue(mockUser);
      mockedCompare.mockResolvedValue(false as never);

      await expect(
        service.login('admin@test.com', 'wrongpassword'),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should not leak whether email exists in error message', async () => {
      mockUsersService.user.mockResolvedValue(null);

      try {
        await service.login('unknown@test.com', 'password123');
      } catch (e) {
        expect((e as UnauthorizedException).message).toBe(
          'Credenciales inválidas',
        );
      }
    });
  });

  describe('refresh', () => {
    it('should rotate tokens and return new access + refresh', async () => {
      mockRedisService.getUserIdByRefreshToken.mockResolvedValue('user-1');
      mockRedisService.getRefreshToken.mockResolvedValue('old-refresh-token');
      mockUsersService.user.mockResolvedValue(mockUser);

      const result = await service.refresh('old-refresh-token');

      expect(result.accessToken).toBe('signed-jwt-token');
      expect(result.refreshToken).toBeDefined();
      expect(result.refreshToken).not.toBe('old-refresh-token');
      expect(result.user.id).toBe('user-1');
      expect(mockRedisService.rotateRefreshToken).toHaveBeenCalledWith(
        'user-1',
        'old-refresh-token',
        expect.any(String),
        expect.any(Number),
      );
    });

    it('should throw if refresh token not found in Redis lookup', async () => {
      mockRedisService.getUserIdByRefreshToken.mockResolvedValue(null);

      await expect(service.refresh('invalid-token')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw if token does not match active token for user', async () => {
      mockRedisService.getUserIdByRefreshToken.mockResolvedValue('user-1');
      mockRedisService.getRefreshToken.mockResolvedValue('different-token');

      await expect(service.refresh('old-refresh-token')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw if user became inactive between token issuance', async () => {
      mockRedisService.getUserIdByRefreshToken.mockResolvedValue('user-1');
      mockRedisService.getRefreshToken.mockResolvedValue('valid-token');
      mockUsersService.user.mockResolvedValue({ ...mockUser, isActive: false });

      await expect(service.refresh('valid-token')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw if user was deleted', async () => {
      mockRedisService.getUserIdByRefreshToken.mockResolvedValue('user-1');
      mockRedisService.getRefreshToken.mockResolvedValue('valid-token');
      mockUsersService.user.mockResolvedValue(null);

      await expect(service.refresh('valid-token')).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });

  describe('logout', () => {
    it('should delete refresh token and blacklist access token', async () => {
      mockJwtService.decode.mockReturnValue({
        sub: 'user-1',
        role: 'ADMIN',
        jti: 'jti-123',
        exp: Math.floor(Date.now() / 1000) + 600,
      });

      await service.logout('user-1', 'access-token', 'refresh-token');

      expect(mockRedisService.deleteRefreshToken).toHaveBeenCalledWith(
        'user-1',
        'refresh-token',
      );
      expect(mockRedisService.blacklistAccessToken).toHaveBeenCalledWith(
        'jti-123',
        expect.any(Number),
      );
    });

    it('should handle logout without access token', async () => {
      await service.logout('user-1', undefined, 'refresh-token');

      expect(mockRedisService.deleteRefreshToken).toHaveBeenCalledWith(
        'user-1',
        'refresh-token',
      );
      expect(mockRedisService.blacklistAccessToken).not.toHaveBeenCalled();
    });

    it('should call deleteRefreshToken without token param when no refresh token', async () => {
      await service.logout('user-1', undefined, undefined);

      expect(mockRedisService.deleteRefreshToken).toHaveBeenCalledWith(
        'user-1',
      );
    });

    it('should skip blacklist if decoded token has no jti', async () => {
      mockJwtService.decode.mockReturnValue({
        sub: 'user-1',
        role: 'ADMIN',
      });

      await service.logout('user-1', 'access-token', 'refresh-token');

      expect(mockRedisService.blacklistAccessToken).not.toHaveBeenCalled();
    });

    it('should skip blacklist if decoded token has no exp', async () => {
      mockJwtService.decode.mockReturnValue({
        sub: 'user-1',
        role: 'ADMIN',
        jti: 'jti-123',
      });

      await service.logout('user-1', 'access-token', 'refresh-token');

      expect(mockRedisService.blacklistAccessToken).not.toHaveBeenCalled();
    });
  });

  describe('getProfile', () => {
    it('should return user profile without passwordHash', async () => {
      mockUsersService.user.mockResolvedValue(mockUser);

      const result = await service.getProfile('user-1');

      expect(result).not.toHaveProperty('passwordHash');
      expect(result.email).toBe('admin@test.com');
      expect(result.name).toBe('Admin');
      expect(result.role).toBe('ADMIN');
    });

    it('should throw UnauthorizedException if user not found', async () => {
      mockUsersService.user.mockResolvedValue(null);

      await expect(service.getProfile('nonexistent')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw UnauthorizedException if user is inactive', async () => {
      mockUsersService.user.mockResolvedValue({ ...mockUser, isActive: false });

      await expect(service.getProfile('user-1')).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });
});
