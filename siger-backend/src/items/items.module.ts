import { Module } from '@nestjs/common';
import { ItemsController } from './items.controller';
import { ItemsService } from './items.service';
import { PrismaService } from 'src/prisma.service';
import { DocumentModule } from 'src/document/document.module';

@Module({
  imports: [DocumentModule],
  controllers: [ItemsController],
  providers: [ItemsService, PrismaService]
})
export class ItemsModule { }
