import {
  NotFoundException,
  InternalServerErrorException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { MinioService } from './minio.service';

// Must mock minio before importing StorageService (which imports MinioService → minio)
jest.mock('minio', () => ({
  Client: jest.fn().mockImplementation(() => ({})),
}));

// Mock fs module
jest.mock('fs', () => ({
  existsSync: jest.fn().mockReturnValue(true),
  mkdirSync: jest.fn(),
  writeFileSync: jest.fn(),
  createReadStream: jest.fn(),
}));

import { existsSync, mkdirSync, writeFileSync, createReadStream } from 'fs';
import { StorageService } from './storage.service';

const mockedExistsSync = existsSync as jest.MockedFunction<typeof existsSync>;
const mockedMkdirSync = mkdirSync as jest.MockedFunction<typeof mkdirSync>;
const mockedWriteFileSync = writeFileSync as jest.MockedFunction<
  typeof writeFileSync
>;
const mockedCreateReadStream = createReadStream as jest.MockedFunction<
  typeof createReadStream
>;

const mockMinioService = {
  uploadObject: jest.fn(),
  getObject: jest.fn(),
  deleteObject: jest.fn(),
};

describe('StorageService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedExistsSync.mockReturnValue(true);
  });

  describe('local storage mode', () => {
    let service: StorageService;

    beforeEach(() => {
      process.env.FILE_STORAGE_TYPE = 'local';
      process.env.FILE_STORAGE_BASE_PATH = '/tmp/test-uploads';
      mockedExistsSync.mockReturnValue(true);
      service = new StorageService(mockMinioService as any);
    });

    it('should save file locally and return relative path', async () => {
      mockedExistsSync.mockReturnValue(true);

      const result = await service.saveFile(
        'process/doc/v1.0-file.pdf',
        Buffer.from('test'),
        'application/pdf',
      );

      expect(result).toBe('process/doc/v1.0-file.pdf');
      expect(mockedWriteFileSync).toHaveBeenCalled();
    });

    it('should create directory if it does not exist', async () => {
      mockedExistsSync.mockReturnValue(false);

      await service.saveFile(
        'process/doc/v1.0-file.pdf',
        Buffer.from('test'),
        'application/pdf',
      );

      expect(mockedMkdirSync).toHaveBeenCalledWith(expect.any(String), {
        recursive: true,
      });
    });

    it('should throw InternalServerErrorException on write failure', async () => {
      mockedExistsSync.mockReturnValue(true);
      mockedWriteFileSync.mockImplementationOnce(() => {
        throw new Error('Disk full');
      });

      await expect(
        service.saveFile(
          'path/file.pdf',
          Buffer.from('test'),
          'application/pdf',
        ),
      ).rejects.toThrow(InternalServerErrorException);
    });

    it('should return a readable stream for existing local file', async () => {
      mockedExistsSync.mockReturnValue(true);
      const fakeStream = { pipe: jest.fn() };
      mockedCreateReadStream.mockReturnValue(fakeStream as any);

      const result = await service.getFileStream('process/doc/file.pdf');

      expect(result).toBe(fakeStream);
    });

    it('should throw NotFoundException if local file does not exist', async () => {
      mockedExistsSync.mockReturnValueOnce(true);
      const svc = new StorageService(mockMinioService as any);
      mockedExistsSync.mockReturnValue(false);

      await expect(svc.getFileStream('nonexistent/file.pdf')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should normalize backslashes in paths', async () => {
      mockedExistsSync.mockReturnValue(true);

      const result = await service.saveFile(
        'process\\doc\\file.pdf',
        Buffer.from('test'),
        'application/pdf',
      );

      expect(result).not.toContain('\\');
    });
  });

  describe('bucket storage mode', () => {
    let service: StorageService;

    beforeEach(() => {
      process.env.FILE_STORAGE_TYPE = 'bucket';
      mockedExistsSync.mockReturnValue(true);
      service = new StorageService(mockMinioService as any);
    });

    it('should upload to MinIO and return relative path', async () => {
      mockMinioService.uploadObject.mockResolvedValue(undefined);

      const result = await service.saveFile(
        'process/doc/v1.0-file.pdf',
        Buffer.from('test'),
        'application/pdf',
      );

      expect(result).toBe('process/doc/v1.0-file.pdf');
      expect(mockMinioService.uploadObject).toHaveBeenCalledWith(
        'process/doc/v1.0-file.pdf',
        Buffer.from('test'),
        'application/pdf',
      );
    });

    it('should get file stream from MinIO', async () => {
      const fakeStream = { pipe: jest.fn() };
      mockMinioService.getObject.mockResolvedValue(fakeStream);

      const result = await service.getFileStream('process/doc/file.pdf');

      expect(result).toBe(fakeStream);
      expect(mockMinioService.getObject).toHaveBeenCalledWith(
        'process/doc/file.pdf',
      );
    });
  });
});
