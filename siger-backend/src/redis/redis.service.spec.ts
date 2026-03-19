import { RedisService } from './redis.service';

// Mock ioredis
const mockPipeline = {
  set: jest.fn().mockReturnThis(),
  del: jest.fn().mockReturnThis(),
  exec: jest.fn().mockResolvedValue([]),
};

const mockRedisClient = {
  get: jest.fn(),
  set: jest.fn(),
  del: jest.fn(),
  pipeline: jest.fn().mockReturnValue(mockPipeline),
  on: jest.fn(),
};

jest.mock('ioredis', () => {
  return {
    __esModule: true,
    default: jest.fn().mockImplementation(() => mockRedisClient),
  };
});

describe('RedisService', () => {
  let service: RedisService;

  beforeEach(() => {
    service = new RedisService();
    jest.clearAllMocks();
    // Re-setup pipeline mock after clearAllMocks
    mockRedisClient.pipeline.mockReturnValue(mockPipeline);
    mockPipeline.set.mockReturnThis();
    mockPipeline.del.mockReturnThis();
    mockPipeline.exec.mockResolvedValue([]);
  });

  describe('setRefreshToken', () => {
    it('should store refresh token and lookup atomically via pipeline', async () => {
      await service.setRefreshToken('user-1', 'token-abc', 604800);

      expect(mockRedisClient.pipeline).toHaveBeenCalled();
      expect(mockPipeline.set).toHaveBeenCalledWith(
        'refresh_token:user-1',
        'token-abc',
        'EX',
        604800,
      );
      expect(mockPipeline.set).toHaveBeenCalledWith(
        'refresh_lookup:token-abc',
        'user-1',
        'EX',
        604800,
      );
      expect(mockPipeline.exec).toHaveBeenCalled();
    });
  });

  describe('getRefreshToken', () => {
    it('should return the stored refresh token for a user', async () => {
      mockRedisClient.get.mockResolvedValue('token-abc');

      const result = await service.getRefreshToken('user-1');

      expect(result).toBe('token-abc');
      expect(mockRedisClient.get).toHaveBeenCalledWith('refresh_token:user-1');
    });

    it('should return null if no token stored', async () => {
      mockRedisClient.get.mockResolvedValue(null);

      const result = await service.getRefreshToken('unknown');

      expect(result).toBeNull();
    });
  });

  describe('getUserIdByRefreshToken', () => {
    it('should return userId from refresh lookup', async () => {
      mockRedisClient.get.mockResolvedValue('user-1');

      const result = await service.getUserIdByRefreshToken('token-abc');

      expect(result).toBe('user-1');
      expect(mockRedisClient.get).toHaveBeenCalledWith(
        'refresh_lookup:token-abc',
      );
    });

    it('should return null for unknown token', async () => {
      mockRedisClient.get.mockResolvedValue(null);

      const result = await service.getUserIdByRefreshToken('unknown-token');

      expect(result).toBeNull();
    });
  });

  describe('rotateRefreshToken', () => {
    it('should atomically replace old token with new in pipeline', async () => {
      await service.rotateRefreshToken(
        'user-1',
        'old-token',
        'new-token',
        604800,
      );

      expect(mockPipeline.set).toHaveBeenCalledWith(
        'refresh_token:user-1',
        'new-token',
        'EX',
        604800,
      );
      expect(mockPipeline.del).toHaveBeenCalledWith('refresh_lookup:old-token');
      expect(mockPipeline.set).toHaveBeenCalledWith(
        'refresh_lookup:new-token',
        'user-1',
        'EX',
        604800,
      );
      expect(mockPipeline.exec).toHaveBeenCalled();
    });
  });

  describe('deleteRefreshToken', () => {
    it('should delete refresh token and lookup when token is provided', async () => {
      await service.deleteRefreshToken('user-1', 'token-abc');

      expect(mockPipeline.del).toHaveBeenCalledWith('refresh_token:user-1');
      expect(mockPipeline.del).toHaveBeenCalledWith('refresh_lookup:token-abc');
      expect(mockPipeline.exec).toHaveBeenCalled();
    });

    it('should look up active token if none provided', async () => {
      mockRedisClient.get.mockResolvedValue('active-token');

      await service.deleteRefreshToken('user-1');

      expect(mockRedisClient.get).toHaveBeenCalledWith('refresh_token:user-1');
      expect(mockPipeline.del).toHaveBeenCalledWith('refresh_token:user-1');
      expect(mockPipeline.del).toHaveBeenCalledWith(
        'refresh_lookup:active-token',
      );
    });

    it('should only delete refresh key if no active token found', async () => {
      mockRedisClient.get.mockResolvedValue(null);

      await service.deleteRefreshToken('user-1');

      expect(mockPipeline.del).toHaveBeenCalledWith('refresh_token:user-1');
      // Should not call del for lookup since activeToken is null
      expect(mockPipeline.del).toHaveBeenCalledTimes(1);
    });
  });

  describe('blacklistAccessToken', () => {
    it('should store jti in blacklist with TTL', async () => {
      await service.blacklistAccessToken('jti-123', 600);

      expect(mockRedisClient.set).toHaveBeenCalledWith(
        'blacklist:jti-123',
        '1',
        'EX',
        600,
      );
    });

    it('should skip if jti is empty', async () => {
      await service.blacklistAccessToken('', 600);

      expect(mockRedisClient.set).not.toHaveBeenCalled();
    });

    it('should skip if ttl is zero or negative', async () => {
      await service.blacklistAccessToken('jti-123', 0);
      expect(mockRedisClient.set).not.toHaveBeenCalled();

      await service.blacklistAccessToken('jti-123', -1);
      expect(mockRedisClient.set).not.toHaveBeenCalled();
    });
  });

  describe('isAccessTokenBlacklisted', () => {
    it('should return true if jti is blacklisted', async () => {
      mockRedisClient.get.mockResolvedValue('1');

      const result = await service.isAccessTokenBlacklisted('jti-123');

      expect(result).toBe(true);
      expect(mockRedisClient.get).toHaveBeenCalledWith('blacklist:jti-123');
    });

    it('should return false if jti is not blacklisted', async () => {
      mockRedisClient.get.mockResolvedValue(null);

      const result = await service.isAccessTokenBlacklisted('jti-123');

      expect(result).toBe(false);
    });

    it('should return false for empty jti', async () => {
      const result = await service.isAccessTokenBlacklisted('');

      expect(result).toBe(false);
      expect(mockRedisClient.get).not.toHaveBeenCalled();
    });
  });
});
