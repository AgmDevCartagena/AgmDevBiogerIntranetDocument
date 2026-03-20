import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { createReadStream, existsSync, mkdirSync, writeFileSync } from 'fs';
import { dirname, join, normalize } from 'path';
import { MinioService } from './minio.service';

type StorageType = 'local' | 'bucket';

@Injectable()
export class StorageService {
  private readonly storageType: StorageType =
    (process.env.FILE_STORAGE_TYPE as StorageType) ?? 'bucket';
  private readonly basePath =
    process.env.FILE_STORAGE_BASE_PATH ?? join(process.cwd(), 'uploads');

  constructor(private readonly minio: MinioService) {
    if (this.storageType === 'local' && !existsSync(this.basePath)) {
      mkdirSync(this.basePath, { recursive: true });
    }
  }

  async saveFile(
    relativePath: string,
    data: Buffer,
    contentType: string,
  ): Promise<string> {
    const normalizedRelativePath = this.normalizeRelativePath(relativePath);

    if (this.storageType === 'local') {
      const fullPath = join(this.basePath, normalizedRelativePath);
      const fullDir = dirname(fullPath);
      if (!existsSync(fullDir)) {
        mkdirSync(fullDir, { recursive: true });
      }
      try {
        writeFileSync(fullPath, data);
      } catch {
        throw new InternalServerErrorException(
          'No se pudo guardar el archivo en almacenamiento local',
        );
      }
      return normalizedRelativePath;
    }

    await this.minio.uploadObject(normalizedRelativePath, data, contentType);
    return normalizedRelativePath;
  }

  async getFileStream(relativePath: string) {
    const normalizedRelativePath = this.normalizeRelativePath(relativePath);

    if (this.storageType === 'local') {
      const fullPath = join(this.basePath, normalizedRelativePath);
      if (!existsSync(fullPath)) {
        throw new NotFoundException('Archivo no encontrado');
      }
      return createReadStream(fullPath);
    }

    return this.minio.getObject(normalizedRelativePath);
  }

  private normalizeRelativePath(path: string) {
    return normalize(path).replace(/\\/g, '/').replace(/^\/+/, '');
  }
}
