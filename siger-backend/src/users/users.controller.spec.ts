import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException } from '@nestjs/common';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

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

const mockUsersService = {
  users: jest.fn(),
  findByEmail: jest.fn(),
  createUser: jest.fn(),
  updateUser: jest.fn(),
  hashPassword: jest.fn(),
};

describe('UsersController', () => {
  let controller: UsersController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [{ provide: UsersService, useValue: mockUsersService }],
    }).compile();

    controller = module.get<UsersController>(UsersController);
    jest.clearAllMocks();
  });

  describe('findAll', () => {
    it('should return users without passwordHash', async () => {
      mockUsersService.users.mockResolvedValue([mockUser]);

      const result = await controller.findAll();

      expect(result).toHaveLength(1);
      expect(result[0]).not.toHaveProperty('passwordHash');
      expect(result[0]).toHaveProperty('email', 'test@test.com');
    });

    it('should order by createdAt desc', async () => {
      mockUsersService.users.mockResolvedValue([]);

      await controller.findAll();

      expect(mockUsersService.users).toHaveBeenCalledWith({
        orderBy: { createdAt: 'desc' },
      });
    });
  });

  describe('create', () => {
    it('should create a new user and return without passwordHash', async () => {
      mockUsersService.findByEmail.mockResolvedValue(null);
      mockUsersService.hashPassword.mockResolvedValue('$2a$12$newhash');
      mockUsersService.createUser.mockResolvedValue(mockUser);

      const result = await controller.create({
        name: 'Test User',
        email: 'test@test.com',
        password: 'password123',
        role: 'EDITOR' as any,
      });

      expect(result).not.toHaveProperty('passwordHash');
      expect(mockUsersService.hashPassword).toHaveBeenCalledWith('password123');
      expect(mockUsersService.createUser).toHaveBeenCalledWith({
        email: 'test@test.com',
        name: 'Test User',
        passwordHash: '$2a$12$newhash',
        role: 'EDITOR',
      });
    });

    it('should throw ConflictException if email already exists', async () => {
      mockUsersService.findByEmail.mockResolvedValue(mockUser);

      await expect(
        controller.create({
          name: 'Duplicate',
          email: 'test@test.com',
          password: 'password123',
          role: 'EDITOR' as any,
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('should trim the name', async () => {
      mockUsersService.findByEmail.mockResolvedValue(null);
      mockUsersService.hashPassword.mockResolvedValue('hash');
      mockUsersService.createUser.mockResolvedValue(mockUser);

      await controller.create({
        name: '  Test User  ',
        email: 'new@test.com',
        password: 'password123',
        role: 'EDITOR' as any,
      });

      expect(mockUsersService.createUser).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Test User' }),
      );
    });
  });

  describe('update', () => {
    it('should update user and return without passwordHash', async () => {
      mockUsersService.updateUser.mockResolvedValue({
        ...mockUser,
        name: 'Updated',
      });

      const result = await controller.update('user-1', { name: 'Updated' });

      expect(result.name).toBe('Updated');
      expect(result).not.toHaveProperty('passwordHash');
    });

    it('should hash password when provided', async () => {
      mockUsersService.hashPassword.mockResolvedValue('$2a$12$newhash');
      mockUsersService.updateUser.mockResolvedValue(mockUser);

      await controller.update('user-1', { password: 'newpassword' });

      expect(mockUsersService.hashPassword).toHaveBeenCalledWith('newpassword');
      expect(mockUsersService.updateUser).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        data: { passwordHash: '$2a$12$newhash' },
      });
    });

    it('should not hash password when not provided', async () => {
      mockUsersService.updateUser.mockResolvedValue(mockUser);

      await controller.update('user-1', { name: 'Updated' });

      expect(mockUsersService.hashPassword).not.toHaveBeenCalled();
    });

    it('should update email and role', async () => {
      mockUsersService.updateUser.mockResolvedValue(mockUser);

      await controller.update('user-1', {
        email: 'new@test.com',
        role: 'ADMIN' as any,
      });

      expect(mockUsersService.updateUser).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        data: { email: 'new@test.com', role: 'ADMIN' },
      });
    });
  });
});
