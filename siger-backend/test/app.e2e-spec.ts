import request from 'supertest';
import { setupTestApp, TestContext } from './helpers/test-setup';

describe('App (e2e)', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await setupTestApp();
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  it('should bootstrap the application', () => {
    expect(ctx.app).toBeDefined();
    expect(ctx.app.getHttpServer()).toBeDefined();
  });

  it('public endpoints should be accessible without auth', async () => {
    ctx.mockPrisma.process.findMany.mockResolvedValue([]);

    const res = await request(ctx.app.getHttpServer()).get('/api/v1/processes');
    expect(res.status).toBe(200);
  });

  it('protected endpoints should reject unauthenticated requests', async () => {
    const res = await request(ctx.app.getHttpServer()).get('/api/v1/users');
    expect(res.status).toBe(401);
  });
});
