import request from 'supertest';
import { setupTestApp, TestContext } from './helpers/test-setup';

describe('Process (e2e)', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await setupTestApp();
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const mockProcesses = [
    { name: 'Gestión Comercial', slug: 'gestion-comercial' },
    { name: 'Gestión de Operaciones', slug: 'gestion-de-operaciones' },
  ];

  /* ---------------------------------------------------------------- */
  /*  GET /api/v1/processes  (public)                                  */
  /* ---------------------------------------------------------------- */
  describe('GET /processes', () => {
    it('should return process list without authentication', async () => {
      ctx.mockPrisma.process.findMany.mockResolvedValue(mockProcesses);

      const res = await request(ctx.app.getHttpServer()).get(
        '/api/v1/processes',
      );

      expect(res.status).toBe(200);
      expect(res.body).toEqual(mockProcesses);
    });

    it('should return empty array when no processes', async () => {
      ctx.mockPrisma.process.findMany.mockResolvedValue([]);

      const res = await request(ctx.app.getHttpServer()).get(
        '/api/v1/processes',
      );

      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });
  });

  /* ---------------------------------------------------------------- */
  /*  GET /api/v1/processes/:slug  (public)                            */
  /* ---------------------------------------------------------------- */
  describe('GET /processes/:slug', () => {
    it('should return a process with documents', async () => {
      const fullProcess = {
        id: 'proc-1',
        slug: 'gestion-comercial',
        name: 'Gestión Comercial',
        objectiveId: null,
        objective: null,
        characterizationId: null,
        characterization: null,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        deletedAt: null,
        documents: [
          {
            id: 'doc-1',
            code: 'DOC-001',
            name: 'Manual',
            version: '1.0',
            publishedAt: new Date().toISOString(),
            fileName: 'manual.pdf',
            fileMimeType: 'application/pdf',
            fileSizeBytes: 1024,
          },
        ],
      };
      ctx.mockPrisma.process.findUnique.mockResolvedValue(fullProcess);

      const res = await request(ctx.app.getHttpServer()).get(
        '/api/v1/processes/gestion-comercial',
      );

      expect(res.status).toBe(200);
      expect(res.body.slug).toBe('gestion-comercial');
      expect(res.body.documents).toHaveLength(1);
    });

    it('should return 404 for non-existent slug', async () => {
      ctx.mockPrisma.process.findUnique.mockResolvedValue(null);

      const res = await request(ctx.app.getHttpServer()).get(
        '/api/v1/processes/non-existent',
      );

      expect(res.status).toBe(404);
    });
  });
});
