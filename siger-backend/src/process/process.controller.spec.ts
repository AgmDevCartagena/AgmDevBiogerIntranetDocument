import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { ProcessController } from './process.controller';
import { ProcessService } from './process.service';
import { DocumentService } from 'src/document/document.service';

const mockProcessService = {
  findAll: jest.fn(),
  findBySlug: jest.fn(),
  setSpecialDocument: jest.fn(),
  removeSpecialDocument: jest.fn(),
};

const mockDocumentService = {
  create: jest.fn(),
};

describe('ProcessController', () => {
  let controller: ProcessController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProcessController],
      providers: [
        { provide: ProcessService, useValue: mockProcessService },
        { provide: DocumentService, useValue: mockDocumentService },
      ],
    }).compile();

    controller = module.get<ProcessController>(ProcessController);
    jest.clearAllMocks();
  });

  describe('findAll', () => {
    it('should return all processes', async () => {
      const processes = [
        { name: 'Gestión Comercial', slug: 'gestion-comercial' },
      ];
      mockProcessService.findAll.mockResolvedValue(processes);

      const result = await controller.findAll();

      expect(result).toEqual(processes);
    });
  });

  describe('findBySlug', () => {
    it('should return process with documents', async () => {
      const process = {
        id: 'proc-1',
        name: 'Gestión Comercial',
        documents: [],
      };
      mockProcessService.findBySlug.mockResolvedValue(process);

      const result = await controller.findBySlug('gestion-comercial');

      expect(result).toEqual(process);
    });

    it('should throw NotFoundException if process not found', async () => {
      mockProcessService.findBySlug.mockResolvedValue(null);

      await expect(controller.findBySlug('nonexistent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
