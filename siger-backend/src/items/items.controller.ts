import { BadRequestException, Body, Controller, Delete, Get, NotFoundException, Param, Patch, Post, UploadedFile, UseInterceptors } from '@nestjs/common';
import { ItemsService } from './items.service';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { FileInterceptor } from '@nestjs/platform-express';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import type { SafeUser } from 'src/auth/decorators/current-user.decorator';
import { Public } from 'src/auth/decorators/public.decorator';
import { UpdateDocumentDto } from 'src/document/dto/update-document.dto';
import { CreateDocumentDto } from 'src/document/dto/create-document.dto';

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


@Controller('items')
export class ItemsController {
    constructor(
        private readonly itemsService: ItemsService,
    ) { }

    @Roles('ADMIN', 'EDITOR')
    @Post()
    async create(
        @Body('processId') processId: string,
        @Body('title') title: string,
        @Body('slug') slug: string,
        @Body('url') url?: string) {
        return this.itemsService.create(processId, title, slug, url);
    }

    @Public()
    @Get('by-process/:processSlug')
    async findAll(@Param('processSlug') processSlug: string) {
        return this.itemsService.findAll(processSlug);
    }

    @Public()
    @Get(':slug')
    async findBySlug(@Param('slug') slug: string) {
        return this.itemsService.findBySlug(slug);
    }

    @Roles('ADMIN', 'EDITOR')
    @Post(':id/documents')
    @UseInterceptors(FileInterceptor('file', {
        limits: { fileSize: MAX_FILE_SIZE },
    }))
    async uploadDocuments(
        @Param('id') id: string,
        @Body() body: CreateDocumentDto,
        @UploadedFile() file: Express.Multer.File,
        @CurrentUser() user: SafeUser
    ) {
        const item = await this.itemsService.findById(id);
        if (!item) throw new NotFoundException('Item no encontrado');
        validateSpecialFile(file);

        const doc = await this.itemsService.createDocument(
            item.id,
            user.id,
            body.name || `${item.title}`,
            body.code || `doc-${Date.now()}`,
            body.version || '1.0',
            body.publishedAt || new Date().toISOString(),
            file,
        )

        return doc;
    }

    @Roles('ADMIN', 'EDITOR')
    @Patch(':id/documents/:code')
    @UseInterceptors(FileInterceptor('file', {
        limits: { fileSize: MAX_FILE_SIZE },
    }))
    async updateDocument(
        @Param('id') id: string,
        @Param('code') code: string,
        @Body() dto: UpdateDocumentDto,
        @UploadedFile() file: Express.Multer.File | undefined,
        @CurrentUser() user: SafeUser
    ) {
        const item = await this.itemsService.findById(id);
        if (!item) throw new NotFoundException('Item no encontrado');

        if (file) validateSpecialFile(file);

        return this.itemsService.updateDocument(
            item.id,
            code,
            user.id,
            dto.name,
            dto.code,
            dto.version,
            dto.publishedAt,
            file,
        );
    }


    

    @Roles('ADMIN', 'EDITOR')
    @Delete(':id')
    async removeObjective(@Param('id') id: string) {
        await this.itemsService.softDelete(id)
        return { message: 'Objetivo removido' };
    }


    @Roles('ADMIN', 'EDITOR')
    @Patch(':id')
    async update(
        @Param('id') id: string,
        @Body('title') title?: string,
        @Body('slug') slug?: string,
        @Body('url') url?: string
    ) {
        return this.itemsService.update(id, title, slug, url);
    }

    
}
