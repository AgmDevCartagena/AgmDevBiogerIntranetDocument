import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { DocumentService } from './document.service';
import { PrismaService } from 'src/prisma.service';
import { StorageService } from './storage/storage.service';

const mockDoc = {
  id: 'doc-1',
  code: 'DOC-001',
  name: 'Manual de Procesos',
  version: '1.0',
  publishedAt: new Date(),
  fileUrl: 'gestion-comercial/manual-de-procesos/v1.0-123-abc.pdf',
  fileName: 'manual.pdf',
  fileMimeType: 'application/pdf',
  fileSizeBytes: 5000,
  isActive: true,
  deletedAt: null,
  processId: 'proc-1',
  uploadedById: 'user-1',
  createdAt: new Date(),
  updatedAt: new Date(),
};

const mockFile = {
  originalname: 'document.pdf',
  mimetype: 'application/pdf',
  size: 5000,
  buffer: Buffer.from('test'),
} as Express.Multer.File;

const mockPrisma = {
  document: {
    findMany: jest.fn(),
    findFirst: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    count: jest.fn(),
  },
  documentHistory: {
    create: jest.fn(),
    findMany: jest.fn(),
  },
  process: {
    findUnique: jest.fn(),
  },
};

const mockStorage = {
  saveFile: jest.fn().mockResolvedValue('stored/path/file.pdf'),
  getFileStream: jest.fn(),
};

describe('DocumentService', () => {
  let service: DocumentService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DocumentService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: StorageService, useValue: mockStorage },
      ],
    }).compile();

    service = module.get<DocumentService>(DocumentService);
    jest.clearAllMocks();
  });

  describe('findByProcess', () => {
    it('should return active documents for a process', async () => {
      mockPrisma.document.findMany.mockResolvedValue([mockDoc]);

      const result = await service.findByProcess('proc-1');

      expect(result).toHaveLength(1);
      expect(mockPrisma.document.findMany).toHaveBeenCalledWith({
        where: { processId: 'proc-1', isActive: true, deletedAt: null },
        select: expect.objectContaining({
          code: true,
          name: true,
          version: true,
        }),
        orderBy: { code: 'asc' },
      });
    });
  });

  describe('findByCode', () => {
    it('should return a document by process and code', async () => {
      mockPrisma.document.findFirst.mockResolvedValue(mockDoc);

      const result = await service.findByCode('proc-1', 'DOC-001');

      expect(result).toEqual(mockDoc);
    });

    it('should throw NotFoundException if document not found', async () => {
      mockPrisma.document.findFirst.mockResolvedValue(null);

      await expect(service.findByCode('proc-1', 'DOC-999')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('findById', () => {
    it('should return document by id', async () => {
      mockPrisma.document.findUnique.mockResolvedValue(mockDoc);

      const result = await service.findById('doc-1');

      expect(result).toEqual(mockDoc);
    });

    it('should throw NotFoundException if not found', async () => {
      mockPrisma.document.findUnique.mockResolvedValue(null);

      await expect(service.findById('nonexistent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('create', () => {
    it('should create document with auto-generated code and version 1.0', async () => {
      mockPrisma.process.findUnique.mockResolvedValue({
        name: 'Gestión Comercial',
      });
      mockPrisma.document.count.mockResolvedValue(0);
      mockPrisma.document.create.mockResolvedValue({
        ...mockDoc,
        code: 'DOC-001',
      });

      const result = await service.create(
        'proc-1',
        'user-1',
        'Manual',
        mockFile,
      );

      expect(result.code).toBe('DOC-001');
      expect(mockPrisma.document.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          code: 'DOC-001',
          name: 'Manual',
          version: '1.0',
          processId: 'proc-1',
          uploadedById: 'user-1',
        }),
      });
    });

    it('should generate DOC-002 when one document already exists', async () => {
      mockPrisma.process.findUnique.mockResolvedValue({
        name: 'Gestión Comercial',
      });
      mockPrisma.document.count.mockResolvedValue(1);
      mockPrisma.document.create.mockResolvedValue({
        ...mockDoc,
        code: 'DOC-002',
      });

      await service.create('proc-1', 'user-1', 'Manual 2', mockFile);

      expect(mockPrisma.document.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ code: 'DOC-002' }),
      });
    });

    it('should throw NotFoundException if process does not exist', async () => {
      mockPrisma.process.findUnique.mockResolvedValue(null);

      await expect(
        service.create('proc-999', 'user-1', 'Manual', mockFile),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException for file exceeding 100 MB', async () => {
      const bigFile = { ...mockFile, size: 101 * 1024 * 1024 };

      await expect(
        service.create(
          'proc-1',
          'user-1',
          'Big File',
          bigFile as Express.Multer.File,
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException for disallowed MIME type', async () => {
      const badFile = { ...mockFile, mimetype: 'application/zip' };

      await expect(
        service.create(
          'proc-1',
          'user-1',
          'Zip File',
          badFile as Express.Multer.File,
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('should accept all allowed MIME types', async () => {
      const allowedTypes = [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'image/png',
        'image/jpeg',
        'image/svg+xml',
        'image/webp',
      ];

      for (const mime of allowedTypes) {
        mockPrisma.process.findUnique.mockResolvedValue({ name: 'Test' });
        mockPrisma.document.count.mockResolvedValue(0);
        mockPrisma.document.create.mockResolvedValue(mockDoc);
        jest.clearAllMocks();

        mockPrisma.process.findUnique.mockResolvedValue({ name: 'Test' });
        mockPrisma.document.count.mockResolvedValue(0);
        mockPrisma.document.create.mockResolvedValue(mockDoc);

        const file = { ...mockFile, mimetype: mime };
        await expect(
          service.create(
            'proc-1',
            'user-1',
            'Doc',
            file as Express.Multer.File,
          ),
        ).resolves.toBeDefined();
      }
    });
  });

  describe('update', () => {
    it('should update only name without creating history if no file', async () => {
      mockPrisma.document.findFirst.mockResolvedValue(mockDoc);
      mockPrisma.process.findUnique.mockResolvedValue({
        name: 'Gestión Comercial',
      });
      mockPrisma.document.update.mockResolvedValue({
        ...mockDoc,
        name: 'New Name',
      });

      const result = await service.update(
        'proc-1',
        'DOC-001',
        'user-1',
        'New Name',
      );

      expect(result.name).toBe('New Name');
      expect(mockPrisma.documentHistory.create).not.toHaveBeenCalled();
    });

    it('should increment version and save history when file is replaced', async () => {
      mockPrisma.document.findFirst.mockResolvedValue(mockDoc);
      mockPrisma.process.findUnique.mockResolvedValue({
        name: 'Gestión Comercial',
      });
      mockPrisma.documentHistory.create.mockResolvedValue({});
      mockPrisma.document.update.mockResolvedValue({
        ...mockDoc,
        version: '1.1',
      });

      const result = await service.update(
        'proc-1',
        'DOC-001',
        'user-1',
        undefined,
        mockFile,
      );

      expect(result.version).toBe('1.1');
      expect(mockPrisma.documentHistory.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          documentId: 'doc-1',
          version: '1.0',
          fileUrl: mockDoc.fileUrl,
          changedById: 'user-1',
        }),
      });
      expect(mockPrisma.document.update).toHaveBeenCalledWith({
        where: { id: 'doc-1' },
        data: expect.objectContaining({
          version: '1.1',
        }),
      });
    });

    it('should throw NotFoundException if document not found', async () => {
      mockPrisma.document.findFirst.mockResolvedValue(null);

      await expect(
        service.update('proc-1', 'DOC-999', 'user-1', 'Name'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should validate file when provided during update', async () => {
      mockPrisma.document.findFirst.mockResolvedValue(mockDoc);
      mockPrisma.process.findUnique.mockResolvedValue({ name: 'Test' });
      const badFile = { ...mockFile, mimetype: 'application/zip' };

      await expect(
        service.update(
          'proc-1',
          'DOC-001',
          'user-1',
          undefined,
          badFile as Express.Multer.File,
        ),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('softDelete', () => {
    it('should set isActive to false and deletedAt', async () => {
      mockPrisma.document.findUnique.mockResolvedValue(mockDoc);
      mockPrisma.document.update.mockResolvedValue({
        ...mockDoc,
        isActive: false,
        deletedAt: new Date(),
      });

      const result = await service.softDelete('doc-1');

      expect(result.isActive).toBe(false);
      expect(result.deletedAt).toBeDefined();
      expect(mockPrisma.document.update).toHaveBeenCalledWith({
        where: { id: 'doc-1' },
        data: { isActive: false, deletedAt: expect.any(Date) },
      });
    });

    it('should throw NotFoundException if document does not exist', async () => {
      mockPrisma.document.findUnique.mockResolvedValue(null);

      await expect(service.softDelete('nonexistent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('getHistory', () => {
    it('should return version history ordered by changedAt desc', async () => {
      const history = [
        {
          id: 'h1',
          documentId: 'doc-1',
          version: '1.0',
          changedAt: new Date(),
          changedBy: { name: 'Admin', email: 'admin@test.com' },
        },
      ];
      mockPrisma.documentHistory.findMany.mockResolvedValue(history);

      const result = await service.getHistory('doc-1');

      expect(result).toEqual(history);
      expect(mockPrisma.documentHistory.findMany).toHaveBeenCalledWith({
        where: { documentId: 'doc-1' },
        orderBy: { changedAt: 'desc' },
        include: { changedBy: { select: { name: true, email: true } } },
      });
    });
  });

  describe('search', () => {
    it('should search by document name, code, or process name', async () => {
      mockPrisma.document.findMany.mockResolvedValue([mockDoc]);

      const result = await service.search('Manual');

      expect(result).toHaveLength(1);
      expect(mockPrisma.document.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            isActive: true,
            deletedAt: null,
            OR: expect.arrayContaining([
              { name: { contains: 'Manual', mode: 'insensitive' } },
              { code: { contains: 'Manual', mode: 'insensitive' } },
              expect.objectContaining({
                process: { name: { contains: 'Manual', mode: 'insensitive' } },
              }),
            ]),
          }),
        }),
      );
    });

    it('should search with processId filter', async () => {
      mockPrisma.document.findMany.mockResolvedValue([]);

      await service.search(undefined, 'proc-1');

      expect(mockPrisma.document.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            processId: 'proc-1',
          }),
        }),
      );
    });

    it('should return all active documents with no query', async () => {
      mockPrisma.document.findMany.mockResolvedValue([]);

      await service.search();

      expect(mockPrisma.document.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { isActive: true, deletedAt: null },
        }),
      );
    });
  });

  describe('getFileStream', () => {
    it('should delegate to storage service', async () => {
      const mockStream = { pipe: jest.fn() };
      mockStorage.getFileStream.mockResolvedValue(mockStream);

      const result = await service.getFileStream('some/path/file.pdf');

      expect(result).toBe(mockStream);
      expect(mockStorage.getFileStream).toHaveBeenCalledWith(
        'some/path/file.pdf',
      );
    });
  });
});
