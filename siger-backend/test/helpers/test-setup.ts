import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import cookieParser from 'cookie-parser';
import { hash } from 'bcryptjs';
import { AuthModule } from 'src/auth/auth.module';
import { UsersModule } from 'src/users/users.module';
import { ProcessModule } from 'src/process/process.module';
import { DocumentModule } from 'src/document/document.module';
import { AppController } from 'src/app.controller';
import { AppService } from 'src/app.service';
import { PrismaService } from 'src/prisma.service';
import { RedisService } from 'src/redis/redis.service';
import { MinioService } from 'src/document/storage/minio.service';
import { StorageService } from 'src/document/storage/storage.service';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { JwtService } from 'src/auth/jwt/jwt.service';

/* ------------------------------------------------------------------ */
/*  In-memory Redis replacement                                       */
/* ------------------------------------------------------------------ */
export class InMemoryRedisService {
  private store = new Map<string, string>();

  async setRefreshToken(userId: string, token: string, _ttl: number) {
    this.store.set(`rt:${userId}`, token);
    this.store.set(`rl:${token}`, userId);
  }

  async getRefreshToken(userId: string) {
    return this.store.get(`rt:${userId}`) ?? null;
  }

  async getUserIdByRefreshToken(token: string) {
    return this.store.get(`rl:${token}`) ?? null;
  }

  async rotateRefreshToken(
    userId: string,
    oldToken: string,
    newToken: string,
    _ttl: number,
  ) {
    this.store.set(`rt:${userId}`, newToken);
    this.store.delete(`rl:${oldToken}`);
    this.store.set(`rl:${newToken}`, userId);
  }

  async deleteRefreshToken(userId: string, token?: string) {
    const active = token ?? this.store.get(`rt:${userId}`) ?? undefined;
    this.store.delete(`rt:${userId}`);
    if (active) this.store.delete(`rl:${active}`);
  }

  async blacklistAccessToken(jti: string, ttl: number) {
    if (!jti || ttl <= 0) return;
    this.store.set(`bl:${jti}`, '1');
  }

  async isAccessTokenBlacklisted(jti: string) {
    if (!jti) return false;
    return this.store.get(`bl:${jti}`) === '1';
  }

  clear() {
    this.store.clear();
  }
}

/* ------------------------------------------------------------------ */
/*  Mock factories                                                     */
/* ------------------------------------------------------------------ */
export function createMockPrisma() {
  return {
    user: {
      findUnique: jest.fn(),
      findMany: jest.fn().mockResolvedValue([]),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    process: {
      findUnique: jest.fn(),
      findMany: jest.fn().mockResolvedValue([]),
    },
    document: {
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn().mockResolvedValue([]),
      create: jest.fn(),
      update: jest.fn(),
      count: jest.fn().mockResolvedValue(0),
    },
    documentHistory: {
      create: jest.fn(),
      findMany: jest.fn().mockResolvedValue([]),
    },
  };
}

export type MockPrisma = ReturnType<typeof createMockPrisma>;

export function createMockStorage() {
  return {
    saveFile: jest.fn().mockResolvedValue('test/path/file.pdf'),
    getFileStream: jest.fn(),
  };
}

export function createMockMinio() {
  return {
    onModuleInit: jest.fn(),
    uploadObject: jest.fn(),
    getObject: jest.fn(),
    deleteObject: jest.fn(),
  };
}

/* ------------------------------------------------------------------ */
/*  Test user fixtures                                                 */
/* ------------------------------------------------------------------ */
const TEST_PASSWORD = 'Password123';

export async function createTestUsers() {
  const passwordHash = await hash(TEST_PASSWORD, 4); // low rounds for speed

  const admin = {
    id: 'admin-id-1',
    name: 'Admin User',
    email: 'admin@test.com',
    passwordHash,
    role: 'ADMIN' as const,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
  };

  const editor = {
    id: 'editor-id-1',
    name: 'Editor User',
    email: 'editor@test.com',
    passwordHash,
    role: 'EDITOR' as const,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
  };

  const inactive = {
    id: 'inactive-id-1',
    name: 'Inactive User',
    email: 'inactive@test.com',
    passwordHash,
    role: 'EDITOR' as const,
    isActive: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
  };

  return { admin, editor, inactive, password: TEST_PASSWORD };
}

/* ------------------------------------------------------------------ */
/*  App bootstrap (without ThrottlerModule)                            */
/* ------------------------------------------------------------------ */
export interface TestContext {
  app: INestApplication;
  mockPrisma: MockPrisma;
  mockRedis: InMemoryRedisService;
  mockStorage: ReturnType<typeof createMockStorage>;
  mockMinio: ReturnType<typeof createMockMinio>;
  jwtService: JwtService;
}

export async function setupTestApp(): Promise<TestContext> {
  process.env.JWT_SECRET = 'e2e-test-secret-key-very-long';
  process.env.JWT_ACCESS_EXPIRES_IN = '900';
  process.env.JWT_REFRESH_EXPIRES_IN = '604800';
  process.env.FILE_STORAGE_TYPE = 'local';

  const mockPrisma = createMockPrisma();
  const mockRedis = new InMemoryRedisService();
  const mockStorage = createMockStorage();
  const mockMinio = createMockMinio();

  const moduleFixture: TestingModule = await Test.createTestingModule({
    imports: [AuthModule, UsersModule, ProcessModule, DocumentModule],
    controllers: [AppController],
    providers: [
      AppService,
      { provide: APP_GUARD, useClass: JwtAuthGuard },
      { provide: APP_GUARD, useClass: RolesGuard },
    ],
  })
    .overrideProvider(PrismaService)
    .useValue(mockPrisma)
    .overrideProvider(RedisService)
    .useValue(mockRedis)
    .overrideProvider(MinioService)
    .useValue(mockMinio)
    .overrideProvider(StorageService)
    .useValue(mockStorage)
    .compile();

  const app = moduleFixture.createNestApplication();
  app.setGlobalPrefix('api/v1');
  app.use(cookieParser());
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  await app.init();

  const jwtService = moduleFixture.get(JwtService);

  return { app, mockPrisma, mockRedis, mockStorage, mockMinio, jwtService };
}

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */
export function extractCookies(headers: Record<string, unknown>): string[] {
  const raw = headers['set-cookie'] as string[] | undefined;
  if (!raw) return [];
  return raw.map((c) => c.split(';')[0]);
}

export function signToken(
  jwtService: JwtService,
  user: { id: string; role: string },
  jti = 'test-jti',
) {
  return jwtService.sign({ sub: user.id, role: user.role, jti }, 900);
}
