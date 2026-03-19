import { Test, TestingModule } from '@nestjs/testing';
import { UsersService } from './users.service';
import { PrismaService } from 'src/prisma.service';

const mockUser = {
  id: 'user-1',
  name: 'Test User',
  email: 'test@test.com',
  passwordHash: '$2a$12$hashed',
  role: 'EDITOR' as const,
  isActive: true,
  deletedAt: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const mockPrisma = {
  user: {
    findUnique: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
};

describe('UsersService', () => {
  let service: UsersService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
    jest.clearAllMocks();
  });

  describe('user', () => {
    it('should find a user by unique input with deletedAt null', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(mockUser);

      const result = await service.user({ id: 'user-1' });

      expect(result).toEqual(mockUser);
      expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: 'user-1', deletedAt: null },
      });
    });

    it('should return null if user not found', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      const result = await service.user({ id: 'nonexistent' });

      expect(result).toBeNull();
    });

    it('should find user by email', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(mockUser);

      const result = await service.user({ email: 'test@test.com' });

      expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'test@test.com', deletedAt: null },
      });
      expect(result).toEqual(mockUser);
    });
  });

  describe('findByEmail', () => {
    it('should find user by email with deletedAt null', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(mockUser);

      const result = await service.findByEmail('test@test.com');

      expect(result).toEqual(mockUser);
      expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'test@test.com', deletedAt: null },
      });
    });
  });

  describe('users', () => {
    it('should return all active users (deletedAt null)', async () => {
      mockPrisma.user.findMany.mockResolvedValue([mockUser]);

      const result = await service.users({ orderBy: { createdAt: 'desc' } });

      expect(result).toHaveLength(1);
      expect(mockPrisma.user.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { deletedAt: null },
          orderBy: { createdAt: 'desc' },
        }),
      );
    });

    it('should merge custom where with deletedAt null', async () => {
      mockPrisma.user.findMany.mockResolvedValue([]);

      await service.users({ where: { role: 'ADMIN' } });

      expect(mockPrisma.user.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { role: 'ADMIN', deletedAt: null },
        }),
      );
    });

    it('should support pagination with skip and take', async () => {
      mockPrisma.user.findMany.mockResolvedValue([]);

      await service.users({ skip: 0, take: 10 });

      expect(mockPrisma.user.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 0, take: 10 }),
      );
    });
  });

  describe('createUser', () => {
    it('should create a new user', async () => {
      mockPrisma.user.create.mockResolvedValue(mockUser);

      const result = await service.createUser({
        email: 'test@test.com',
        name: 'Test User',
        passwordHash: '$2a$12$hashed',
        role: 'EDITOR',
      });

      expect(result).toEqual(mockUser);
      expect(mockPrisma.user.create).toHaveBeenCalledWith({
        data: {
          email: 'test@test.com',
          name: 'Test User',
          passwordHash: '$2a$12$hashed',
          role: 'EDITOR',
        },
      });
    });
  });

  describe('updateUser', () => {
    it('should update user data', async () => {
      const updated = { ...mockUser, name: 'Updated' };
      mockPrisma.user.update.mockResolvedValue(updated);

      const result = await service.updateUser({
        where: { id: 'user-1' },
        data: { name: 'Updated' },
      });

      expect(result.name).toBe('Updated');
      expect(mockPrisma.user.update).toHaveBeenCalledWith({
        data: { name: 'Updated' },
        where: { id: 'user-1' },
      });
    });
  });

  describe('hashPassword', () => {
    it('should return a bcrypt hash', async () => {
      const hashed = await service.hashPassword('mypassword');

      expect(typeof hashed).toBe('string');
      expect(hashed).not.toBe('mypassword');
      expect(hashed.startsWith('$2a$12$') || hashed.startsWith('$2b$12$')).toBe(
        true,
      );
    });

    it('should produce different hashes for the same input', async () => {
      const hash1 = await service.hashPassword('mypassword');
      const hash2 = await service.hashPassword('mypassword');
      expect(hash1).not.toBe(hash2);
    });
  });
});
