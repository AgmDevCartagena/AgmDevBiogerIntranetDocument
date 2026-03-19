import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { JwtService } from './jwt/jwt.service';
import { UsersService } from 'src/users/users.service';
import { RedisService } from 'src/redis/redis.service';

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: JwtService,
          useValue: { sign: jest.fn(), decode: jest.fn() },
        },
        { provide: UsersService, useValue: { user: jest.fn() } },
        {
          provide: RedisService,
          useValue: {
            setRefreshToken: jest.fn(),
            getUserIdByRefreshToken: jest.fn(),
            getRefreshToken: jest.fn(),
            rotateRefreshToken: jest.fn(),
            deleteRefreshToken: jest.fn(),
            blacklistAccessToken: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
