import 'multer';
import {
  BadRequestException,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Public } from 'src/auth/decorators/public.decorator';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import type { SafeUser } from 'src/auth/decorators/current-user.decorator';
import { ProcessService } from './process.service';
import { DocumentService } from 'src/document/document.service';

const MAX_FILE_SIZE = 100 * 1024 * 1024;

const ALLOWED_SPECIAL_MIMES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/svg+xml',
];

function validateSpecialFile(file: Express.Multer.File) {
  if (!ALLOWED_SPECIAL_MIMES.includes(file.mimetype)) {
    throw new BadRequestException(
      'Solo se permiten archivos PDF e imágenes para este documento.',
    );
  }
}

@Controller('processes')
export class ProcessController {
  constructor(
    private readonly processService: ProcessService,
  ) { }

  @Public()
  @Get()
  findAll() {
    return this.processService.findAll();
  }

  @Public()
  @Get(':slug')
  async findBySlug(@Param('slug') slug: string) {
    const process = await this.processService.findBySlug(slug);
    if (!process) throw new NotFoundException('Proceso no encontrado');
    return process;
  }
}
