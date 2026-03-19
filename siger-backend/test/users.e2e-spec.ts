import request from 'supertest';
import {
  setupTestApp,
  createTestUsers,
  signToken,
  TestContext,
} from './helpers/test-setup';

describe('Users (e2e)', () => {
  let ctx: TestContext;
  let admin: Awaited<ReturnType<typeof createTestUsers>>['admin'];
  let editor: Awaited<ReturnType<typeof createTestUsers>>['editor'];
  let adminToken: string;
  let editorToken: string;

  beforeAll(async () => {
    ctx = await setupTestApp();
    const users = await createTestUsers();
    admin = users.admin;
    editor = users.editor;
    adminToken = signToken(ctx.jwtService, admin);
    editorToken = signToken(ctx.jwtService, editor);
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    // Guard needs to resolve the requesting user
    ctx.mockPrisma.user.findUnique.mockImplementation(({ where }: any) => {
      if (where.id === admin.id || where.email === admin.email)
        return Promise.resolve(admin);
      if (where.id === editor.id || where.email === editor.email)
        return Promise.resolve(editor);
      return Promise.resolve(null);
    });
  });

  /* ---------------------------------------------------------------- */
  /*  GET /api/v1/users                                                */
  /* ---------------------------------------------------------------- */
  describe('GET /users', () => {
    it('should return users list as ADMIN', async () => {
      ctx.mockPrisma.user.findMany.mockResolvedValue([admin, editor]);

      const res = await request(ctx.app.getHttpServer())
        .get('/api/v1/users')
        .set('Cookie', [`access_token=${adminToken}`]);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBe(2);
      // passwordHash must be stripped
      res.body.forEach((u: any) => {
        expect(u).not.toHaveProperty('passwordHash');
      });
    });

    it('should deny EDITOR access (403)', async () => {
      const res = await request(ctx.app.getHttpServer())
        .get('/api/v1/users')
        .set('Cookie', [`access_token=${editorToken}`]);

      expect(res.status).toBe(403);
    });

    it('should deny unauthenticated access (401)', async () => {
      const res = await request(ctx.app.getHttpServer()).get('/api/v1/users');
      expect(res.status).toBe(401);
    });
  });

  /* ---------------------------------------------------------------- */
  /*  POST /api/v1/users                                               */
  /* ---------------------------------------------------------------- */
  describe('POST /users', () => {
    const newUserDto = {
      name: 'New User',
      email: 'new@test.com',
      password: 'StrongPass1',
      role: 'EDITOR',
    };

    it('should create a user as ADMIN', async () => {
      // findByEmail returns null (no duplicate)
      ctx.mockPrisma.user.findUnique.mockImplementation(({ where }: any) => {
        if (where.id === admin.id) return Promise.resolve(admin);
        if (where.email === newUserDto.email) return Promise.resolve(null);
        if (where.email === admin.email) return Promise.resolve(admin);
        return Promise.resolve(null);
      });

      const created = {
        id: 'new-id',
        ...newUserDto,
        passwordHash: 'hashed',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null,
      };
      ctx.mockPrisma.user.create.mockResolvedValue(created);

      const res = await request(ctx.app.getHttpServer())
        .post('/api/v1/users')
        .set('Cookie', [`access_token=${adminToken}`])
        .send(newUserDto);

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        id: 'new-id',
        email: newUserDto.email,
        name: newUserDto.name,
      });
      expect(res.body).not.toHaveProperty('passwordHash');
    });

    it('should reject duplicate email (409)', async () => {
      ctx.mockPrisma.user.findUnique.mockImplementation(({ where }: any) => {
        if (where.id === admin.id) return Promise.resolve(admin);
        if (where.email === newUserDto.email)
          return Promise.resolve({ ...editor, email: newUserDto.email });
        if (where.email === admin.email) return Promise.resolve(admin);
        return Promise.resolve(null);
      });

      const res = await request(ctx.app.getHttpServer())
        .post('/api/v1/users')
        .set('Cookie', [`access_token=${adminToken}`])
        .send(newUserDto);

      expect(res.status).toBe(409);
    });

    it('should validate DTO (missing name)', async () => {
      const res = await request(ctx.app.getHttpServer())
        .post('/api/v1/users')
        .set('Cookie', [`access_token=${adminToken}`])
        .send({ email: 'x@x.com', password: 'StrongPass1', role: 'EDITOR' });

      expect(res.status).toBe(400);
    });

    it('should validate DTO (invalid role)', async () => {
      const res = await request(ctx.app.getHttpServer())
        .post('/api/v1/users')
        .set('Cookie', [`access_token=${adminToken}`])
        .send({
          name: 'X',
          email: 'x@x.com',
          password: 'StrongPass1',
          role: 'INVALID',
        });

      expect(res.status).toBe(400);
    });

    it('should deny EDITOR (403)', async () => {
      const res = await request(ctx.app.getHttpServer())
        .post('/api/v1/users')
        .set('Cookie', [`access_token=${editorToken}`])
        .send(newUserDto);

      expect(res.status).toBe(403);
    });
  });

  /* ---------------------------------------------------------------- */
  /*  PATCH /api/v1/users/:id                                          */
  /* ---------------------------------------------------------------- */
  describe('PATCH /users/:id', () => {
    it('should update a user as ADMIN', async () => {
      const updated = { ...editor, name: 'Updated Name' };
      ctx.mockPrisma.user.update.mockResolvedValue(updated);

      const res = await request(ctx.app.getHttpServer())
        .patch(`/api/v1/users/${editor.id}`)
        .set('Cookie', [`access_token=${adminToken}`])
        .send({ name: 'Updated Name' });

      expect(res.status).toBe(200);
      expect(res.body.name).toBe('Updated Name');
      expect(res.body).not.toHaveProperty('passwordHash');
    });

    it('should deny EDITOR (403)', async () => {
      const res = await request(ctx.app.getHttpServer())
        .patch(`/api/v1/users/${editor.id}`)
        .set('Cookie', [`access_token=${editorToken}`])
        .send({ name: 'X' });

      expect(res.status).toBe(403);
    });
  });
});
