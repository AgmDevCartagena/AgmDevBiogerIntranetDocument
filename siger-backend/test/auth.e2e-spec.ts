import request from 'supertest';
import {
  setupTestApp,
  createTestUsers,
  extractCookies,
  signToken,
  TestContext,
} from './helpers/test-setup';

describe('Auth (e2e)', () => {
  let ctx: TestContext;
  let admin: Awaited<ReturnType<typeof createTestUsers>>['admin'];
  let editor: Awaited<ReturnType<typeof createTestUsers>>['editor'];
  let inactive: Awaited<ReturnType<typeof createTestUsers>>['inactive'];
  let password: string;

  beforeAll(async () => {
    ctx = await setupTestApp();
    const users = await createTestUsers();
    admin = users.admin;
    editor = users.editor;
    inactive = users.inactive;
    password = users.password;
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    ctx.mockRedis.clear();
  });

  /* ---------------------------------------------------------------- */
  /*  POST /api/v1/auth/login                                         */
  /* ---------------------------------------------------------------- */
  describe('POST /auth/login', () => {
    it('should login and set cookies', async () => {
      ctx.mockPrisma.user.findUnique.mockResolvedValue(admin);

      const res = await request(ctx.app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: admin.email, password });

      expect(res.status).toBe(201);
      expect(res.body.user).toMatchObject({
        id: admin.id,
        email: admin.email,
        role: admin.role,
      });

      const cookies = extractCookies(res.headers);
      expect(cookies.some((c) => c.startsWith('access_token='))).toBe(true);
      expect(cookies.some((c) => c.startsWith('refresh_token='))).toBe(true);
    });

    it('should reject wrong password', async () => {
      ctx.mockPrisma.user.findUnique.mockResolvedValue(admin);

      const res = await request(ctx.app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: admin.email, password: 'WrongPassword1' });

      expect(res.status).toBe(401);
    });

    it('should reject non-existent email', async () => {
      ctx.mockPrisma.user.findUnique.mockResolvedValue(null);

      const res = await request(ctx.app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: 'nobody@test.com', password });

      expect(res.status).toBe(401);
    });

    it('should reject inactive user', async () => {
      ctx.mockPrisma.user.findUnique.mockResolvedValue(inactive);

      const res = await request(ctx.app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: inactive.email, password });

      expect(res.status).toBe(401);
    });

    it('should validate DTO (bad email)', async () => {
      const res = await request(ctx.app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: 'not-an-email', password });

      expect(res.status).toBe(400);
    });

    it('should validate DTO (short password)', async () => {
      const res = await request(ctx.app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: admin.email, password: 'short' });

      expect(res.status).toBe(400);
    });
  });

  /* ---------------------------------------------------------------- */
  /*  POST /api/v1/auth/refresh                                        */
  /* ---------------------------------------------------------------- */
  describe('POST /auth/refresh', () => {
    it('should refresh tokens from body', async () => {
      // Login first to get a refresh token
      ctx.mockPrisma.user.findUnique.mockResolvedValue(admin);
      const loginRes = await request(ctx.app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: admin.email, password });

      const cookies = extractCookies(loginRes.headers);
      const refreshCookie = cookies.find((c) => c.startsWith('refresh_token='));
      const refreshToken = refreshCookie!.split('=')[1];

      const res = await request(ctx.app.getHttpServer())
        .post('/api/v1/auth/refresh')
        .send({ refreshToken });

      expect(res.status).toBe(201);
      expect(res.body.user).toMatchObject({ id: admin.id });

      const newCookies = extractCookies(res.headers);
      expect(newCookies.some((c) => c.startsWith('access_token='))).toBe(true);
      expect(newCookies.some((c) => c.startsWith('refresh_token='))).toBe(true);
    });

    it('should refresh tokens from cookie', async () => {
      ctx.mockPrisma.user.findUnique.mockResolvedValue(admin);
      const loginRes = await request(ctx.app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: admin.email, password });

      const cookies = extractCookies(loginRes.headers);

      const res = await request(ctx.app.getHttpServer())
        .post('/api/v1/auth/refresh')
        .set('Cookie', cookies)
        .send({});

      expect(res.status).toBe(201);
    });

    it('should reject when no token provided', async () => {
      const res = await request(ctx.app.getHttpServer())
        .post('/api/v1/auth/refresh')
        .send({});

      expect(res.status).toBe(401);
    });

    it('should reject invalid refresh token', async () => {
      ctx.mockPrisma.user.findUnique.mockResolvedValue(admin);

      const res = await request(ctx.app.getHttpServer())
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: 'invalid-token' });

      expect(res.status).toBe(401);
    });
  });

  /* ---------------------------------------------------------------- */
  /*  GET /api/v1/auth/me                                              */
  /* ---------------------------------------------------------------- */
  describe('GET /auth/me', () => {
    it('should return user profile', async () => {
      ctx.mockPrisma.user.findUnique.mockResolvedValue(admin);
      const token = signToken(ctx.jwtService, admin);

      const res = await request(ctx.app.getHttpServer())
        .get('/api/v1/auth/me')
        .set('Cookie', [`access_token=${token}`]);

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        id: admin.id,
        email: admin.email,
        name: admin.name,
      });
      expect(res.body).not.toHaveProperty('passwordHash');
    });

    it('should reject without token (401)', async () => {
      const res = await request(ctx.app.getHttpServer()).get('/api/v1/auth/me');
      expect(res.status).toBe(401);
    });

    it('should reject blacklisted access token', async () => {
      ctx.mockPrisma.user.findUnique.mockResolvedValue(admin);
      const jti = 'blacklisted-jti';
      const token = signToken(ctx.jwtService, admin, jti);
      await ctx.mockRedis.blacklistAccessToken(jti, 900);

      const res = await request(ctx.app.getHttpServer())
        .get('/api/v1/auth/me')
        .set('Cookie', [`access_token=${token}`]);

      expect(res.status).toBe(401);
    });

    it('should accept token from Authorization header', async () => {
      ctx.mockPrisma.user.findUnique.mockResolvedValue(admin);
      const token = signToken(ctx.jwtService, admin);

      const res = await request(ctx.app.getHttpServer())
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
    });
  });

  /* ---------------------------------------------------------------- */
  /*  POST /api/v1/auth/logout                                         */
  /* ---------------------------------------------------------------- */
  describe('POST /auth/logout', () => {
    it('should logout and clear cookies', async () => {
      ctx.mockPrisma.user.findUnique.mockResolvedValue(admin);

      // Login first
      const loginRes = await request(ctx.app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: admin.email, password });
      const loginCookies = extractCookies(loginRes.headers);

      // Logout
      const res = await request(ctx.app.getHttpServer())
        .post('/api/v1/auth/logout')
        .set('Cookie', loginCookies);

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({ message: 'Sesión cerrada' });

      // Verify cookies are cleared
      const logoutCookies = res.headers['set-cookie'] as string[];
      const accessClear = logoutCookies?.find((c) =>
        c.startsWith('access_token='),
      );
      const refreshClear = logoutCookies?.find((c) =>
        c.startsWith('refresh_token='),
      );
      expect(accessClear).toBeDefined();
      expect(refreshClear).toBeDefined();
    });

    it('should reject unauthenticated logout', async () => {
      const res = await request(ctx.app.getHttpServer()).post(
        '/api/v1/auth/logout',
      );
      expect(res.status).toBe(401);
    });
  });

  /* ---------------------------------------------------------------- */
  /*  Full auth flow                                                    */
  /* ---------------------------------------------------------------- */
  describe('Full auth flow', () => {
    it('login → me → refresh → me → logout', async () => {
      ctx.mockPrisma.user.findUnique.mockResolvedValue(admin);

      // 1. Login
      const loginRes = await request(ctx.app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: admin.email, password });
      expect(loginRes.status).toBe(201);
      const loginCookies = extractCookies(loginRes.headers);

      // 2. Access /me with login cookies
      const meRes = await request(ctx.app.getHttpServer())
        .get('/api/v1/auth/me')
        .set('Cookie', loginCookies);
      expect(meRes.status).toBe(200);
      expect(meRes.body.id).toBe(admin.id);

      // 3. Refresh tokens
      const refreshRes = await request(ctx.app.getHttpServer())
        .post('/api/v1/auth/refresh')
        .set('Cookie', loginCookies)
        .send({});
      expect(refreshRes.status).toBe(201);
      const refreshCookies = extractCookies(refreshRes.headers);

      // 4. Access /me with refreshed cookies
      const me2Res = await request(ctx.app.getHttpServer())
        .get('/api/v1/auth/me')
        .set('Cookie', refreshCookies);
      expect(me2Res.status).toBe(200);

      // 5. Logout
      const logoutRes = await request(ctx.app.getHttpServer())
        .post('/api/v1/auth/logout')
        .set('Cookie', refreshCookies);
      expect(logoutRes.status).toBe(201);
    });
  });
});
