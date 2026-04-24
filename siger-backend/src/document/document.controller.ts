import 'multer';
import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { Public } from 'src/auth/decorators/public.decorator';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import type { SafeUser } from 'src/auth/decorators/current-user.decorator';
import { DocumentService } from './document.service';
import { CreateDocumentDto } from './dto/create-document.dto';
import { UpdateDocumentDto } from './dto/update-document.dto';
import { PrismaService } from 'src/prisma.service';

const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100 MB

@Controller("docs")
export class DocumentController {
  constructor(
    private readonly documentService: DocumentService,
    private readonly prisma: PrismaService,
  ) { }

  // --- Nested under /processes/:slug/documents ---

  @Public()
  @Get('items/:slug/documents')
  async findByProcess(@Param('slug') slug: string) {
    const process = await this.resolveProcess(slug);
    return this.documentService.findByProcess(process.id);
  }

  @Public()
  @Get('items/:slug/documents/:code')
  async findOne(@Param('slug') slug: string, @Param('code') code: string) {
    const process = await this.resolveProcess(slug);
    return this.documentService.findByCode(process.id, code);
  }

  @Roles('ADMIN', 'EDITOR')
  @Post('items/:slug/documents')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_FILE_SIZE } }))
  async create(
    @Param('slug') slug: string,
    @Body() dto: CreateDocumentDto,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: SafeUser,
  ) {
    const process = await this.resolveProcess(slug);
    return this.documentService.create(process.id, user.id, dto.name, file);
  }

  @Roles('ADMIN', 'EDITOR')
  @Patch('items/:slug/documents/:code')
  @UseInterceptors(FileInterceptor('file'))
  async update(
    @Param('slug') slug: string,
    @Param('code') code: string,
    @Body() dto: UpdateDocumentDto,
    @UploadedFile() file: Express.Multer.File | undefined,
    @CurrentUser() user: SafeUser,
  ) {
    const process = await this.resolveProcess(slug);
    return this.documentService.update(
      process.id,
      code,
      user.id,
      dto.name,
      dto.code,
      dto.version,
      dto.publishedAt,
      file,
    );
  }

  // --- Top-level /documents endpoints ---

  @Public()
  @Get('documents/search')
  async search(@Query('q') q?: string, @Query('processId') processId?: string) {
    return this.documentService.search(q, processId);
  }

  @Public()
  @Get('documents/:id/download')
  async download(
    @Param('id') id: string,
    @Query('disposition') disposition: string | undefined,
    @Res() res: Response,
  ) {
    const doc = await this.documentService.findById(id);
    const stream = await this.documentService.getFileStream(doc.fileUrl);
    const mode = disposition === 'attachment' ? 'attachment' : 'inline';
    res.set({
      'Content-Type': doc.fileMimeType,
      'Content-Disposition': `${mode}; filename="${encodeURIComponent(doc.fileName)}"`,
    });
    stream.pipe(res);
  }

  @Roles('ADMIN')
  @Delete('documents/:id')
  async remove(@Param('id') id: string) {
    await this.documentService.softDelete(id);
    return { message: 'Documento eliminado' };
  }

  @Public()
  @Get('documents/:id/history')
  async history(@Param('id') id: string) {
    return this.documentService.getHistory(id);
  }

  private async resolveProcess(slug: string) {
    const process = await this.prisma.processItem.findFirst({
      where: { slug, isActive: true, deletedAt: null },
      select: { id: true },
    });
    if (!process) throw new NotFoundException('Proceso no encontrado');
    return process;
  }
}
