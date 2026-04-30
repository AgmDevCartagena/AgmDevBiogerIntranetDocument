import { Module } from '@nestjs/common';
import { TypesService } from './types.service';
import { TypesController } from './types.controller';
import { PrismaService } from 'src/prisma.service';
import { DocumentModule } from 'src/document/document.module';

@Module({
  imports: [
    DocumentModule,
  ],
  providers: [TypesService, PrismaService],
  controllers: [TypesController]
})
export class TypesModule { }
