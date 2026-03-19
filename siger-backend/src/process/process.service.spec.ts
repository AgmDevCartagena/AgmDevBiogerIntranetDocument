import { Test, TestingModule } from '@nestjs/testing';
import { ProcessService } from './process.service';
import { PrismaService } from 'src/prisma.service';

const mockProcesses = [
  { name: 'Gestión Comercial', slug: 'gestion-comercial' },
  { name: 'Gestión de Operaciones', slug: 'gestion-de-operaciones' },
];

const mockProcessDetail = {
  id: 'proc-1',
  name: 'Gestión Comercial',
  slug: 'gestion-comercial',
  description: 'Proceso comercial',
  isActive: true,
  deletedAt: null,
  documents: [
    {
      id: 'doc-1',
      code: 'DOC-001',
      name: 'Manual',
      version: '1.0',
      publishedAt: new Date(),
      fileName: 'manual.pdf',
      fileMimeType: 'application/pdf',
      fileSizeBytes: 1024,
    },
  ],
};

const mockPrisma = {
  process: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
  },
};

describe('ProcessService', () => {
  let service: ProcessService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProcessService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    service = module.get<ProcessService>(ProcessService);
    jest.clearAllMocks();
  });

  describe('findAll', () => {
    it('should return all active processes with name and slug', async () => {
      mockPrisma.process.findMany.mockResolvedValue(mockProcesses);

      const result = await service.findAll();

      expect(result).toEqual(mockProcesses);
      expect(mockPrisma.process.findMany).toHaveBeenCalledWith({
        where: { isActive: true, deletedAt: null },
        select: { name: true, slug: true },
        orderBy: { name: 'asc' },
      });
    });

    it('should return empty array when no processes exist', async () => {
      mockPrisma.process.findMany.mockResolvedValue([]);

      const result = await service.findAll();

      expect(result).toEqual([]);
    });
  });

  describe('findBySlug', () => {
    it('should return process with documents by slug', async () => {
      mockPrisma.process.findUnique.mockResolvedValue(mockProcessDetail);

      const result = await service.findBySlug('gestion-comercial');

      expect(result).toEqual(mockProcessDetail);
      expect(mockPrisma.process.findUnique).toHaveBeenCalledWith({
        where: { slug: 'gestion-comercial', isActive: true, deletedAt: null },
        include: {
          documents: {
            where: { isActive: true, deletedAt: null },
            select: {
              id: true,
              code: true,
              name: true,
              version: true,
              publishedAt: true,
              fileName: true,
              fileMimeType: true,
              fileSizeBytes: true,
            },
            orderBy: { code: 'asc' },
          },
        },
      });
    });

    it('should return null if process not found', async () => {
      mockPrisma.process.findUnique.mockResolvedValue(null);

      const result = await service.findBySlug('nonexistent');

      expect(result).toBeNull();
    });
  });
});
