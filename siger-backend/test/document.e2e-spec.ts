import request from 'supertest';
import { Readable } from 'stream';
import {
  setupTestApp,
  createTestUsers,
  signToken,
  TestContext,
} from './helpers/test-setup';

describe('Document (e2e)', () => {
  let ctx: TestContext;
  let admin: Awaited<ReturnType<typeof createTestUsers>>['admin'];
  let editor: Awaited<ReturnType<typeof createTestUsers>>['editor'];
  let adminToken: string;
  let editorToken: string;

  const testProcess = {
    id: 'proc-1',
    slug: 'gestion-comercial',
    name: 'Gestión Comercial',
    isActive: true,
    deletedAt: null,
  };

  const testDoc = {
    id: 'doc-1',
    code: 'DOC-001',
    name: 'Manual de Calidad',
    version: '1.0',
    publishedAt: new Date(),
    fileUrl: 'gestion-comercial/manual-de-calidad/v1.0-file.pdf',
    fileName: 'manual.pdf',
    fileMimeType: 'application/pdf',
    fileSizeBytes: 5000,
    isActive: true,
    processId: 'proc-1',
    uploadedById: 'admin-id-1',
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
  };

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
    ctx.mockRedis.clear();

    // Guard user resolution
    ctx.mockPrisma.user.findUnique.mockImplementation(({ where }: any) => {
      if (where.id === admin.id || where.email === admin.email)
        return Promise.resolve(admin);
      if (where.id === editor.id || where.email === editor.email)
        return Promise.resolve(editor);
      return Promise.resolve(null);
    });
  });

  /* ---------------------------------------------------------------- */
  /*  GET /api/v1/processes/:slug/documents (public)                   */
  /* ---------------------------------------------------------------- */
  describe('GET /processes/:slug/documents', () => {
    it('should list documents for a process', async () => {
      ctx.mockPrisma.process.findUnique.mockResolvedValue(testProcess);
      ctx.mockPrisma.document.findMany.mockResolvedValue([testDoc]);

      const res = await request(ctx.app.getHttpServer()).get(
        '/api/v1/processes/gestion-comercial/documents',
      );

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body).toHaveLength(1);
    });

    it('should return 404 for invalid process slug', async () => {
      ctx.mockPrisma.process.findUnique.mockResolvedValue(null);

      const res = await request(ctx.app.getHttpServer()).get(
        '/api/v1/processes/invalid-slug/documents',
      );

      expect(res.status).toBe(404);
    });
  });

  /* ---------------------------------------------------------------- */
  /*  GET /api/v1/processes/:slug/documents/:code (public)             */
  /* ---------------------------------------------------------------- */
  describe('GET /processes/:slug/documents/:code', () => {
    it('should return a document by code', async () => {
      ctx.mockPrisma.process.findUnique.mockResolvedValue(testProcess);
      ctx.mockPrisma.document.findFirst.mockResolvedValue(testDoc);

      const res = await request(ctx.app.getHttpServer()).get(
        '/api/v1/processes/gestion-comercial/documents/DOC-001',
      );

      expect(res.status).toBe(200);
      expect(res.body.code).toBe('DOC-001');
    });

    it('should return 404 for non-existent document', async () => {
      ctx.mockPrisma.process.findUnique.mockResolvedValue(testProcess);
      ctx.mockPrisma.document.findFirst.mockResolvedValue(null);

      const res = await request(ctx.app.getHttpServer()).get(
        '/api/v1/processes/gestion-comercial/documents/DOC-999',
      );

      expect(res.status).toBe(404);
    });
  });

  /* ---------------------------------------------------------------- */
  /*  POST /api/v1/processes/:slug/documents (ADMIN/EDITOR)            */
  /* ---------------------------------------------------------------- */
  describe('POST /processes/:slug/documents', () => {
    it('should upload a document as EDITOR', async () => {
      ctx.mockPrisma.process.findUnique.mockResolvedValue(testProcess);
      ctx.mockPrisma.document.count.mockResolvedValue(0);
      ctx.mockPrisma.document.create.mockResolvedValue(testDoc);

      const res = await request(ctx.app.getHttpServer())
        .post('/api/v1/processes/gestion-comercial/documents')
        .set('Cookie', [`access_token=${editorToken}`])
        .field('name', 'Manual de Calidad')
        .attach('file', Buffer.from('PDF content'), {
          filename: 'manual.pdf',
          contentType: 'application/pdf',
        });

      expect(res.status).toBe(201);
      expect(res.body.code).toBe('DOC-001');
    });

    it('should upload a document as ADMIN', async () => {
      ctx.mockPrisma.process.findUnique.mockResolvedValue(testProcess);
      ctx.mockPrisma.document.count.mockResolvedValue(1);
      const doc2 = { ...testDoc, id: 'doc-2', code: 'DOC-002' };
      ctx.mockPrisma.document.create.mockResolvedValue(doc2);

      const res = await request(ctx.app.getHttpServer())
        .post('/api/v1/processes/gestion-comercial/documents')
        .set('Cookie', [`access_token=${adminToken}`])
        .field('name', 'Second Document')
        .attach('file', Buffer.from('PDF content'), {
          filename: 'doc.pdf',
          contentType: 'application/pdf',
        });

      expect(res.status).toBe(201);
    });

    it('should deny unauthenticated upload (401)', async () => {
      const res = await request(ctx.app.getHttpServer())
        .post('/api/v1/processes/gestion-comercial/documents')
        .field('name', 'Test')
        .attach('file', Buffer.from('data'), {
          filename: 'test.pdf',
          contentType: 'application/pdf',
        });

      expect(res.status).toBe(401);
    });

    it('should reject disallowed MIME type', async () => {
      ctx.mockPrisma.process.findUnique.mockResolvedValue(testProcess);

      const res = await request(ctx.app.getHttpServer())
        .post('/api/v1/processes/gestion-comercial/documents')
        .set('Cookie', [`access_token=${editorToken}`])
        .field('name', 'Bad File')
        .attach('file', Buffer.from('exe content'), {
          filename: 'virus.exe',
          contentType: 'application/x-msdownload',
        });

      expect(res.status).toBe(400);
    });
  });

  /* ---------------------------------------------------------------- */
  /*  PATCH /api/v1/processes/:slug/documents/:code (ADMIN/EDITOR)     */
  /* ---------------------------------------------------------------- */
  describe('PATCH /processes/:slug/documents/:code', () => {
    it('should update document name only', async () => {
      ctx.mockPrisma.process.findUnique.mockResolvedValue(testProcess);
      ctx.mockPrisma.document.findFirst.mockResolvedValue(testDoc);
      const updated = { ...testDoc, name: 'Nuevo Nombre' };
      ctx.mockPrisma.document.update.mockResolvedValue(updated);

      const res = await request(ctx.app.getHttpServer())
        .patch('/api/v1/processes/gestion-comercial/documents/DOC-001')
        .set('Cookie', [`access_token=${editorToken}`])
        .send({ name: 'Nuevo Nombre' });

      expect(res.status).toBe(200);
      expect(res.body.name).toBe('Nuevo Nombre');
    });

    it('should update document with new file (version increment)', async () => {
      ctx.mockPrisma.process.findUnique.mockResolvedValue(testProcess);
      ctx.mockPrisma.document.findFirst.mockResolvedValue(testDoc);
      ctx.mockPrisma.documentHistory.create.mockResolvedValue({});
      const updated = { ...testDoc, version: '1.1' };
      ctx.mockPrisma.document.update.mockResolvedValue(updated);

      const res = await request(ctx.app.getHttpServer())
        .patch('/api/v1/processes/gestion-comercial/documents/DOC-001')
        .set('Cookie', [`access_token=${editorToken}`])
        .attach('file', Buffer.from('New content'), {
          filename: 'manual-v2.pdf',
          contentType: 'application/pdf',
        });

      expect(res.status).toBe(200);
      expect(res.body.version).toBe('1.1');
      expect(ctx.mockPrisma.documentHistory.create).toHaveBeenCalled();
    });
  });

  /* ---------------------------------------------------------------- */
  /*  GET /api/v1/documents/search (public)                            */
  /* ---------------------------------------------------------------- */
  describe('GET /documents/search', () => {
    it('should search documents by query', async () => {
      ctx.mockPrisma.document.findMany.mockResolvedValue([testDoc]);

      const res = await request(ctx.app.getHttpServer())
        .get('/api/v1/documents/search')
        .query({ q: 'manual' });

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });

    it('should search with processId filter', async () => {
      ctx.mockPrisma.document.findMany.mockResolvedValue([testDoc]);

      const res = await request(ctx.app.getHttpServer())
        .get('/api/v1/documents/search')
        .query({ q: 'manual', processId: 'proc-1' });

      expect(res.status).toBe(200);
    });

    it('should return all documents without filters', async () => {
      ctx.mockPrisma.document.findMany.mockResolvedValue([]);

      const res = await request(ctx.app.getHttpServer()).get(
        '/api/v1/documents/search',
      );

      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });
  });

  /* ---------------------------------------------------------------- */
  /*  GET /api/v1/documents/:id/download (public)                      */
  /* ---------------------------------------------------------------- */
  describe('GET /documents/:id/download', () => {
    it('should download document inline', async () => {
      ctx.mockPrisma.document.findUnique.mockResolvedValue(testDoc);
      const readable = new Readable();
      readable.push('file content');
      readable.push(null);
      ctx.mockStorage.getFileStream.mockResolvedValue(readable);

      const res = await request(ctx.app.getHttpServer()).get(
        '/api/v1/documents/doc-1/download',
      );

      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toContain('application/pdf');
      expect(res.headers['content-disposition']).toContain('inline');
    });

    it('should download document as attachment', async () => {
      ctx.mockPrisma.document.findUnique.mockResolvedValue(testDoc);
      const readable = new Readable();
      readable.push('file content');
      readable.push(null);
      ctx.mockStorage.getFileStream.mockResolvedValue(readable);

      const res = await request(ctx.app.getHttpServer())
        .get('/api/v1/documents/doc-1/download')
        .query({ disposition: 'attachment' });

      expect(res.status).toBe(200);
      expect(res.headers['content-disposition']).toContain('attachment');
    });

    it('should return 404 for non-existent document', async () => {
      ctx.mockPrisma.document.findUnique.mockResolvedValue(null);

      const res = await request(ctx.app.getHttpServer()).get(
        '/api/v1/documents/bad-id/download',
      );

      expect(res.status).toBe(404);
    });
  });

  /* ---------------------------------------------------------------- */
  /*  DELETE /api/v1/documents/:id (ADMIN only)                        */
  /* ---------------------------------------------------------------- */
  describe('DELETE /documents/:id', () => {
    it('should soft-delete as ADMIN', async () => {
      ctx.mockPrisma.document.findUnique.mockResolvedValue(testDoc);
      ctx.mockPrisma.document.update.mockResolvedValue({
        ...testDoc,
        isActive: false,
        deletedAt: new Date(),
      });

      const res = await request(ctx.app.getHttpServer())
        .delete('/api/v1/documents/doc-1')
        .set('Cookie', [`access_token=${adminToken}`]);

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ message: 'Documento eliminado' });
    });

    it('should deny EDITOR (403)', async () => {
      const res = await request(ctx.app.getHttpServer())
        .delete('/api/v1/documents/doc-1')
        .set('Cookie', [`access_token=${editorToken}`]);

      expect(res.status).toBe(403);
    });

    it('should deny unauthenticated (401)', async () => {
      const res = await request(ctx.app.getHttpServer()).delete(
        '/api/v1/documents/doc-1',
      );

      expect(res.status).toBe(401);
    });
  });

  /* ---------------------------------------------------------------- */
  /*  GET /api/v1/documents/:id/history (public)                       */
  /* ---------------------------------------------------------------- */
  describe('GET /documents/:id/history', () => {
    it('should return document history', async () => {
      const history = [
        {
          id: 'h-1',
          documentId: 'doc-1',
          version: '1.0',
          fileUrl: 'old-url',
          fileName: 'old.pdf',
          fileMimeType: 'application/pdf',
          fileSizeBytes: 1000,
          changedAt: new Date().toISOString(),
          changedById: admin.id,
          changedBy: { name: admin.name, email: admin.email },
        },
      ];
      ctx.mockPrisma.documentHistory.findMany.mockResolvedValue(history);

      const res = await request(ctx.app.getHttpServer()).get(
        '/api/v1/documents/doc-1/history',
      );

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0].version).toBe('1.0');
    });

    it('should return empty history for new document', async () => {
      ctx.mockPrisma.documentHistory.findMany.mockResolvedValue([]);

      const res = await request(ctx.app.getHttpServer()).get(
        '/api/v1/documents/doc-1/history',
      );

      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });
  });
});
