import {
  Injectable,
  InternalServerErrorException,
  OnModuleInit,
} from '@nestjs/common';
import { Client } from 'minio';

@Injectable()
export class MinioService implements OnModuleInit {
  private readonly storageType = process.env.FILE_STORAGE_TYPE ?? 'bucket';
  private readonly bucketName = process.env.MINIO_BUCKET_NAME ?? 'siger-docs';
  private readonly client = new Client({
    endPoint: process.env.MINIO_ENDPOINT ?? 'localhost',
    port: Number(process.env.MINIO_PORT ?? 9000),
    useSSL: (process.env.MINIO_USE_SSL ?? 'false') === 'true',
    accessKey: process.env.MINIO_ACCESS_KEY ?? 'minioadmin',
    secretKey: process.env.MINIO_SECRET_KEY ?? 'minioadmin',
  });

  async onModuleInit() {
    if (this.storageType !== 'bucket') return;
    await this.ensureBucketExists();
  }

  async uploadObject(key: string, data: Buffer, contentType: string) {
    try {
      await this.client.putObject(this.bucketName, key, data, undefined, {
        'Content-Type': contentType,
      });
    } catch {
      throw new InternalServerErrorException('No se pudo guardar el archivo');
    }
  }

  async getObject(key: string) {
    try {
      return await this.client.getObject(this.bucketName, key);
    } catch {
      throw new InternalServerErrorException(
        'No se pudo recuperar el archivo desde MinIO',
      );
    }
  }

  async deleteObject(key: string) {
    try {
      await this.client.removeObject(this.bucketName, key);
    } catch {
      // Non-critical cleanup error
    }
  }

  private async ensureBucketExists() {
    try {
      const exists = await this.client.bucketExists(this.bucketName);
      if (!exists) {
        await this.client.makeBucket(this.bucketName);
      }
    } catch {
      throw new InternalServerErrorException(
        'No se pudo inicializar el bucket de MinIO',
      );
    }
  }
}
