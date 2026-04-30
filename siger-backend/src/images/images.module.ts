import { Module } from '@nestjs/common';
import { ImagesService } from './images.service';
import { ImagesController } from './images.controller';
import { PrismaService } from 'src/prisma.service';
import { MinioService } from 'src/document/storage/minio.service';
import { StorageService } from 'src/document/storage/storage.service';

@Module({
  providers: [ImagesService, PrismaService, MinioService, StorageService],
  controllers: [ImagesController]
})
export class ImagesModule {}
