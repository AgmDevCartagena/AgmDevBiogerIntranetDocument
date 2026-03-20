import { InternalServerErrorException } from '@nestjs/common';
import { MinioService } from './minio.service';

// Mock minio Client
const mockPutObject = jest.fn();
const mockGetObject = jest.fn();
const mockRemoveObject = jest.fn();
const mockBucketExists = jest.fn();
const mockMakeBucket = jest.fn();

jest.mock('minio', () => ({
  Client: jest.fn().mockImplementation(() => ({
    putObject: mockPutObject,
    getObject: mockGetObject,
    removeObject: mockRemoveObject,
    bucketExists: mockBucketExists,
    makeBucket: mockMakeBucket,
  })),
}));

describe('MinioService', () => {
  let service: MinioService;

  beforeEach(() => {
    process.env.FILE_STORAGE_TYPE = 'bucket';
    process.env.MINIO_BUCKET_NAME = 'test-bucket';
    service = new MinioService();
    jest.clearAllMocks();
  });

  describe('onModuleInit', () => {
    it('should create bucket if it does not exist', async () => {
      mockBucketExists.mockResolvedValue(false);
      mockMakeBucket.mockResolvedValue(undefined);

      await service.onModuleInit();

      expect(mockBucketExists).toHaveBeenCalledWith('test-bucket');
      expect(mockMakeBucket).toHaveBeenCalledWith('test-bucket');
    });

    it('should skip bucket creation if it already exists', async () => {
      mockBucketExists.mockResolvedValue(true);

      await service.onModuleInit();

      expect(mockMakeBucket).not.toHaveBeenCalled();
    });

    it('should skip init if storage type is not bucket', async () => {
      process.env.FILE_STORAGE_TYPE = 'local';
      const localService = new MinioService();

      await localService.onModuleInit();

      expect(mockBucketExists).not.toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException if bucket init fails', async () => {
      mockBucketExists.mockRejectedValue(new Error('Connection refused'));

      await expect(service.onModuleInit()).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('uploadObject', () => {
    it('should upload data to MinIO', async () => {
      mockPutObject.mockResolvedValue(undefined);

      await service.uploadObject(
        'key/file.pdf',
        Buffer.from('data'),
        'application/pdf',
      );

      expect(mockPutObject).toHaveBeenCalledWith(
        'test-bucket',
        'key/file.pdf',
        Buffer.from('data'),
        undefined,
        { 'Content-Type': 'application/pdf' },
      );
    });

    it('should throw InternalServerErrorException on upload failure', async () => {
      mockPutObject.mockRejectedValue(new Error('Upload failed'));

      await expect(
        service.uploadObject(
          'key/file.pdf',
          Buffer.from('data'),
          'application/pdf',
        ),
      ).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('getObject', () => {
    it('should return stream from MinIO', async () => {
      const fakeStream = { pipe: jest.fn() };
      mockGetObject.mockResolvedValue(fakeStream);

      const result = await service.getObject('key/file.pdf');

      expect(result).toBe(fakeStream);
      expect(mockGetObject).toHaveBeenCalledWith('test-bucket', 'key/file.pdf');
    });

    it('should throw InternalServerErrorException on get failure', async () => {
      mockGetObject.mockRejectedValue(new Error('Not found'));

      await expect(service.getObject('key/file.pdf')).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('deleteObject', () => {
    it('should remove object from MinIO', async () => {
      mockRemoveObject.mockResolvedValue(undefined);

      await service.deleteObject('key/file.pdf');

      expect(mockRemoveObject).toHaveBeenCalledWith(
        'test-bucket',
        'key/file.pdf',
      );
    });

    it('should not throw on delete failure (non-critical)', async () => {
      mockRemoveObject.mockRejectedValue(new Error('Delete failed'));

      await expect(service.deleteObject('key/file.pdf')).resolves.not.toThrow();
    });
  });
});
