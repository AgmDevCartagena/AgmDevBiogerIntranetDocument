import { BadRequestException, Body, Controller, Delete, Get, NotFoundException, Param, Post, UploadedFile, UseInterceptors } from '@nestjs/common';
import { ItemsService } from './items.service';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { FileInterceptor } from '@nestjs/platform-express';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import type { SafeUser } from 'src/auth/decorators/current-user.decorator';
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


@Controller('items')
export class ItemsController {
    constructor(
        private readonly itemsService: ItemsService,
        private readonly documentService: DocumentService
    ) { }

    @Roles('ADMIN', 'EDITOR')
    @Post()
    async create(
        @Body('processId') processId: string,
        @Body('title') title: string,
        @Body('slug') slug: string) {
        return this.itemsService.create(processId, title, slug);
    }

    @Roles('ADMIN', 'EDITOR')
    @Get('by-process/:processSlug')
    async findAll(@Param('processSlug') processSlug: string) {
        return this.itemsService.findAll(processSlug);
    }

    @Roles('ADMIN', 'EDITOR')
    @Get(':slug')
    async findBySlug(@Param('slug') slug: string) {
        return this.itemsService.findBySlug(slug);
    }

    @Roles('ADMIN', 'EDITOR')
    @Post(':slug')
    @UseInterceptors(FileInterceptor('file', {
        limits: { fileSize: MAX_FILE_SIZE },
    }))
    async uploadDocuments(
        @Param('slug') slug: string,
        @UploadedFile() file: Express.Multer.File,
        @CurrentUser() user: SafeUser
    ) {
        const item = await this.itemsService.findBySlug(slug);
        if (!item) throw new NotFoundException('Item no encontrado');
        validateSpecialFile(file);

        const doc = await this.documentService.create(
            item.id,
            user.id,
            `${item.title}`,
            file,
        )

        return doc;
    }

    @Roles('ADMIN', 'EDITOR')
    @Delete(':slug')
    async removeObjective(@Param('slug') slug: string) {
        return { message: 'Objetivo removido' };
    }

    
}
