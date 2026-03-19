import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { DocumentController } from './document.controller';
import { DocumentService } from './document.service';
import { PrismaService } from 'src/prisma.service';

const mockDocumentService = {
  findByProcess: jest.fn(),
  findByCode: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  softDelete: jest.fn(),
  getHistory: jest.fn(),
  search: jest.fn(),
  getFileStream: jest.fn(),
};

const mockPrisma = {
  process: {
    findUnique: jest.fn(),
  },
};

const mockUser = {
  id: 'user-1',
  role: 'ADMIN',
  email: 'admin@test.com',
  name: 'Admin',
};

describe('DocumentController', () => {
  let controller: DocumentController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DocumentController],
      providers: [
        { provide: DocumentService, useValue: mockDocumentService },
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    controller = module.get<DocumentController>(DocumentController);
    jest.clearAllMocks();
  });

  describe('findByProcess', () => {
    it('should return documents for a process slug', async () => {
      mockPrisma.process.findUnique.mockResolvedValue({ id: 'proc-1' });
      mockDocumentService.findByProcess.mockResolvedValue([
        { code: 'DOC-001' },
      ]);

      const result = await controller.findByProcess('gestion-comercial');

      expect(result).toHaveLength(1);
      expect(mockDocumentService.findByProcess).toHaveBeenCalledWith('proc-1');
    });

    it('should throw NotFoundException if process not found', async () => {
      mockPrisma.process.findUnique.mockResolvedValue(null);

      await expect(controller.findByProcess('nonexistent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('findOne', () => {
    it('should return a document by slug and code', async () => {
      mockPrisma.process.findUnique.mockResolvedValue({ id: 'proc-1' });
      mockDocumentService.findByCode.mockResolvedValue({ code: 'DOC-001' });

      const result = await controller.findOne('gestion-comercial', 'DOC-001');

      expect(result.code).toBe('DOC-001');
    });
  });

  describe('create', () => {
    it('should create a document under a process', async () => {
      mockPrisma.process.findUnique.mockResolvedValue({ id: 'proc-1' });
      mockDocumentService.create.mockResolvedValue({
        code: 'DOC-001',
        name: 'Manual',
      });

      const file = {
        originalname: 'doc.pdf',
        mimetype: 'application/pdf',
        size: 1000,
        buffer: Buffer.from('test'),
      } as Express.Multer.File;

      const result = await controller.create(
        'gestion-comercial',
        { name: 'Manual' },
        file,
        mockUser as any,
      );

      expect(result.code).toBe('DOC-001');
      expect(mockDocumentService.create).toHaveBeenCalledWith(
        'proc-1',
        'user-1',
        'Manual',
        file,
      );
    });
  });

  describe('update', () => {
    it('should update a document', async () => {
      mockPrisma.process.findUnique.mockResolvedValue({ id: 'proc-1' });
      mockDocumentService.update.mockResolvedValue({
        code: 'DOC-001',
        name: 'Updated',
      });

      const result = await controller.update(
        'gestion-comercial',
        'DOC-001',
        { name: 'Updated' },
        undefined,
        mockUser as any,
      );

      expect(result.name).toBe('Updated');
      expect(mockDocumentService.update).toHaveBeenCalledWith(
        'proc-1',
        'DOC-001',
        'user-1',
        'Updated',
        undefined,
      );
    });
  });

  describe('search', () => {
    it('should search documents by query', async () => {
      mockDocumentService.search.mockResolvedValue([{ code: 'DOC-001' }]);

      const result = await controller.search('Manual');

      expect(result).toHaveLength(1);
      expect(mockDocumentService.search).toHaveBeenCalledWith(
        'Manual',
        undefined,
      );
    });

    it('should search with processId filter', async () => {
      mockDocumentService.search.mockResolvedValue([]);

      await controller.search(undefined, 'proc-1');

      expect(mockDocumentService.search).toHaveBeenCalledWith(
        undefined,
        'proc-1',
      );
    });
  });

  describe('download', () => {
    it('should serve file inline by default', async () => {
      const mockDoc = {
        fileUrl: 'path/file.pdf',
        fileMimeType: 'application/pdf',
        fileName: 'manual.pdf',
      };
      mockDocumentService.findById.mockResolvedValue(mockDoc);
      const mockStream = { pipe: jest.fn() };
      mockDocumentService.getFileStream.mockResolvedValue(mockStream);

      const res = {
        set: jest.fn(),
      } as any;

      await controller.download('doc-1', undefined, res);

      expect(res.set).toHaveBeenCalledWith({
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'inline; filename="manual.pdf"',
      });
      expect(mockStream.pipe).toHaveBeenCalledWith(res);
    });

    it('should serve as attachment when disposition=attachment', async () => {
      const mockDoc = {
        fileUrl: 'path/file.pdf',
        fileMimeType: 'application/pdf',
        fileName: 'manual.pdf',
      };
      mockDocumentService.findById.mockResolvedValue(mockDoc);
      const mockStream = { pipe: jest.fn() };
      mockDocumentService.getFileStream.mockResolvedValue(mockStream);

      const res = { set: jest.fn() } as any;

      await controller.download('doc-1', 'attachment', res);

      expect(res.set).toHaveBeenCalledWith(
        expect.objectContaining({
          'Content-Disposition': 'attachment; filename="manual.pdf"',
        }),
      );
    });
  });

  describe('remove', () => {
    it('should soft delete and return message', async () => {
      mockDocumentService.softDelete.mockResolvedValue({});

      const result = await controller.remove('doc-1');

      expect(result).toEqual({ message: 'Documento eliminado' });
      expect(mockDocumentService.softDelete).toHaveBeenCalledWith('doc-1');
    });
  });

  describe('history', () => {
    it('should return document version history', async () => {
      const history = [{ version: '1.0', changedAt: new Date() }];
      mockDocumentService.getHistory.mockResolvedValue(history);

      const result = await controller.history('doc-1');

      expect(result).toEqual(history);
      expect(mockDocumentService.getHistory).toHaveBeenCalledWith('doc-1');
    });
  });
});
