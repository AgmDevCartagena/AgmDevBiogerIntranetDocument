import { Module } from '@nestjs/common';
import { DocumentService } from './document.service';
import { DocumentController } from './document.controller';
import { PrismaService } from 'src/prisma.service';
import { MinioService } from './storage/minio.service';
import { StorageService } from './storage/storage.service';

@Module({
  controllers: [DocumentController],
  providers: [DocumentService, PrismaService, MinioService, StorageService],
  exports: [DocumentService, ],
})
export class DocumentModule {}
