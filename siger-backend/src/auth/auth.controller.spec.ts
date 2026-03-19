import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

const mockAuthService = {
  login: jest.fn(),
  refresh: jest.fn(),
  logout: jest.fn(),
  getProfile: jest.fn(),
};

const mockResponse = () => {
  const res: any = {};
  res.cookie = jest.fn().mockReturnValue(res);
  res.clearCookie = jest.fn().mockReturnValue(res);
  return res;
};

const mockRequest = (overrides: any = {}) => ({
  cookies: {},
  headers: {},
  ...overrides,
});

describe('AuthController', () => {
  let controller: AuthController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: mockAuthService }],
    }).compile();

    controller = module.get<AuthController>(AuthController);
    jest.clearAllMocks();
  });

  describe('login', () => {
    it('should set cookies and return user on successful login', async () => {
      const loginResult = {
        accessToken: 'at-123',
        refreshToken: 'rt-456',
        user: {
          id: 'u1',
          name: 'Admin',
          email: 'admin@test.com',
          role: 'ADMIN',
        },
      };
      mockAuthService.login.mockResolvedValue(loginResult);
      const res = mockResponse();

      const result = await controller.login(
        { email: 'admin@test.com', password: 'password123' },
        res,
      );

      expect(result).toEqual({ user: loginResult.user });
      expect(res.cookie).toHaveBeenCalledTimes(2);
      expect(res.cookie).toHaveBeenCalledWith(
        'access_token',
        'at-123',
        expect.objectContaining({ httpOnly: true, sameSite: 'lax', path: '/' }),
      );
      expect(res.cookie).toHaveBeenCalledWith(
        'refresh_token',
        'rt-456',
        expect.objectContaining({ httpOnly: true, sameSite: 'lax', path: '/' }),
      );
    });
  });

  describe('refresh', () => {
    it('should refresh using body token', async () => {
      const refreshResult = {
        accessToken: 'new-at',
        refreshToken: 'new-rt',
        user: {
          id: 'u1',
          name: 'Admin',
          email: 'admin@test.com',
          role: 'ADMIN',
        },
      };
      mockAuthService.refresh.mockResolvedValue(refreshResult);
      const res = mockResponse();
      const req = mockRequest();

      const result = await controller.refresh(
        { refreshToken: 'body-token' },
        req as any,
        res,
      );

      expect(mockAuthService.refresh).toHaveBeenCalledWith('body-token');
      expect(result).toEqual({ user: refreshResult.user });
    });

    it('should refresh using cookie token when body is empty', async () => {
      const refreshResult = {
        accessToken: 'new-at',
        refreshToken: 'new-rt',
        user: {
          id: 'u1',
          name: 'Admin',
          email: 'admin@test.com',
          role: 'ADMIN',
        },
      };
      mockAuthService.refresh.mockResolvedValue(refreshResult);
      const res = mockResponse();
      const req = mockRequest({ cookies: { refresh_token: 'cookie-token' } });

      await controller.refresh({}, req as any, res);

      expect(mockAuthService.refresh).toHaveBeenCalledWith('cookie-token');
    });

    it('should throw UnauthorizedException if no token available', async () => {
      const res = mockResponse();
      const req = mockRequest();

      await expect(controller.refresh({}, req as any, res)).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });

  describe('me', () => {
    it('should return user profile', async () => {
      const profile = {
        id: 'u1',
        name: 'Admin',
        email: 'admin@test.com',
        role: 'ADMIN',
      };
      mockAuthService.getProfile.mockResolvedValue(profile);

      const result = await controller.me({ id: 'u1' } as any);

      expect(result).toEqual(profile);
      expect(mockAuthService.getProfile).toHaveBeenCalledWith('u1');
    });
  });

  describe('logout', () => {
    it('should clear cookies and call logout', async () => {
      mockAuthService.logout.mockResolvedValue(undefined);
      const res = mockResponse();
      const req = mockRequest({
        cookies: { refresh_token: 'rt', access_token: 'at' },
        headers: {},
      });

      const result = await controller.logout(
        { id: 'u1' } as any,
        req as any,
        res,
      );

      expect(result).toEqual({ message: 'Sesión cerrada' });
      expect(res.clearCookie).toHaveBeenCalledWith('access_token', {
        path: '/',
      });
      expect(res.clearCookie).toHaveBeenCalledWith('refresh_token', {
        path: '/',
      });
      expect(mockAuthService.logout).toHaveBeenCalledWith('u1', 'at', 'rt');
    });
  });
});
