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
    private readonly documentService: DocumentService,
  ) {}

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
  @Post(':slug/objective')
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: MAX_FILE_SIZE } }),
  )
  async uploadObjective(
    @Param('slug') slug: string,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: SafeUser,
  ) {
    const process = await this.processService.findBySlug(slug);
    if (!process) throw new NotFoundException('Proceso no encontrado');
    validateSpecialFile(file);

    const doc = await this.documentService.create(
      process.id,
      user.id,
      `Objetivo - ${process.name}`,
      file,
    );
    await this.processService.setSpecialDocument(slug, 'objectiveId', doc.id);
    return doc;
  }

  @Roles('ADMIN', 'EDITOR')
  @Delete(':slug/objective')
  async removeObjective(@Param('slug') slug: string) {
    await this.processService.removeSpecialDocument(slug, 'objectiveId');
    return { message: 'Objetivo removido' };
  }

  @Roles('ADMIN', 'EDITOR')
  @Post(':slug/characterization')
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: MAX_FILE_SIZE } }),
  )
  async uploadCharacterization(
    @Param('slug') slug: string,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: SafeUser,
  ) {
    const process = await this.processService.findBySlug(slug);
    if (!process) throw new NotFoundException('Proceso no encontrado');
    validateSpecialFile(file);

    const doc = await this.documentService.create(
      process.id,
      user.id,
      `Caracterización - ${process.name}`,
      file,
    );
    await this.processService.setSpecialDocument(
      slug,
      'characterizationId',
      doc.id,
    );
    return doc;
  }

  @Roles('ADMIN', 'EDITOR')
  @Delete(':slug/characterization')
  async removeCharacterization(@Param('slug') slug: string) {
    await this.processService.removeSpecialDocument(slug, 'characterizationId');
    return { message: 'Caracterización removida' };
  }

  @Roles('ADMIN', 'EDITOR')
  @Post(':slug/scope')
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: MAX_FILE_SIZE } }),
  )
  async uploadScope(
    @Param('slug') slug: string,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: SafeUser,
  ) {
    const process = await this.processService.findBySlug(slug);
    if (!process) throw new NotFoundException('Proceso no encontrado');
    validateSpecialFile(file);

    const doc = await this.documentService.create(
      process.id,
      user.id,
      `Alcance - ${process.name}`,
      file,
    );
    await this.processService.setSpecialDocument(slug, 'scopeId', doc.id);
    return doc;
  }

  @Roles('ADMIN', 'EDITOR')
  @Delete(':slug/scope')
  async removeScope(@Param('slug') slug: string) {
    await this.processService.removeSpecialDocument(slug, 'scopeId');
    return { message: 'Alcance removido' };
  }

  @Roles('ADMIN', 'EDITOR')
  @Post(':slug/policy')
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: MAX_FILE_SIZE } }),
  )
  async uploadPolicy(
    @Param('slug') slug: string,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: SafeUser,
  ) {
    const process = await this.processService.findBySlug(slug);
    if (!process) throw new NotFoundException('Proceso no encontrado');
    validateSpecialFile(file);

    const doc = await this.documentService.create(
      process.id,
      user.id,
      `Política del SIG - ${process.name}`,
      file,
    );
    await this.processService.setSpecialDocument(slug, 'policyId', doc.id);
    return doc;
  }

  @Roles('ADMIN', 'EDITOR')
  @Delete(':slug/policy')
  async removePolicy(@Param('slug') slug: string) {
    await this.processService.removeSpecialDocument(slug, 'policyId');
    return { message: 'Política del SIG removida' };
  }
}
