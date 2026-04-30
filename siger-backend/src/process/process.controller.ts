import 'multer';
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { Public } from 'src/auth/decorators/public.decorator';
import { ProcessService } from './process.service';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { FileInterceptor } from '@nestjs/platform-express';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import type { SafeUser } from 'src/auth/decorators/current-user.decorator';
import { UpdateDocumentDto } from 'src/document/dto/update-document.dto';

const MAX_FILE_SIZE = 100 * 1024 * 1024;

const ALLOWED_SPECIAL_MIMES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'image/png',
  'image/jpeg',
  'image/svg+xml',
  'image/webp',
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

  @Roles('ADMIN', 'EDITOR')
  @Post(':slug/documents')
  @UseInterceptors(FileInterceptor('file', {
    limits: { fileSize: MAX_FILE_SIZE },
  }))
  async uploadDocument(
    @Param('slug') slug: string,
    @Body('name') name: string,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: SafeUser
  ) {
    const process = await this.processService.findProcessBySlugWithoutItems(slug);
    if (!process) throw new NotFoundException('Proceso no encontrado');
    validateSpecialFile(file);
    const doc = await this.processService.createDocument(
      process.id,
      user.id,
      name || `${process.name}`,
      file
    )
    return doc;
  }


  @Roles('ADMIN', 'EDITOR')
  @Patch(':slug/documents/:code')
  @UseInterceptors(FileInterceptor('file', {
    limits: { fileSize: MAX_FILE_SIZE },
  }))
  async updateDocument(
    @Param('slug') slug: string,
    @Param('code') code: string,
    @Body() dto: UpdateDocumentDto,
    @UploadedFile() file: Express.Multer.File | undefined,
    @CurrentUser() user: SafeUser
  ) {
    const process = await this.processService.findProcessBySlugWithoutItems(slug);
    if (!process) throw new NotFoundException('Proceso no encontrado');
    if (file) validateSpecialFile(file);
    return this.processService.updateDocument(
      process.id,
      code,
      user.id,
      dto.name,
      dto.code,
      dto.version,
      dto.publishedAt,
      file
    );
  }



}
