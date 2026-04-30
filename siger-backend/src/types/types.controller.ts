import { BadRequestException, Body, Controller, Delete, NotFoundException, Param, Patch, Post, UploadedFile, UseInterceptors } from '@nestjs/common';
import { TypesService } from './types.service';
import { DocumentService } from 'src/document/document.service';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import type { SafeUser } from 'src/auth/decorators/current-user.decorator';
import { CreateDocumentDto } from 'src/document/dto/create-document.dto';
import { FileInterceptor } from '@nestjs/platform-express';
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

@Controller('types')
export class TypesController {
    constructor(
        private readonly typeService: TypesService,
    ) { }

    @Roles("ADMIN", "EDITOR")
    @Post()
    async create(
        @Body('name') name: string,
        @Body('itemId') itemId: string
    ) {
        return await this.typeService.create(name, itemId)
    }

    @Roles("ADMIN", "EDITOR")
    @Post(':id/documents')
    @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_FILE_SIZE } }))
    async upload(
        @Param('id') id: string,
        @Body() dto: CreateDocumentDto,
        @UploadedFile() file: Express.Multer.File,
        @CurrentUser() user: SafeUser
    ) {
        const item = await this.typeService.findById(id)
        if (!item) throw new BadRequestException("El item no existe")

        validateSpecialFile(file)
        const document = await this.typeService.createDocument(
            item.id,
            user.id,
            dto.name,
            dto.code || 'doc-' + Date.now(),
            dto.version || '1.0',
            dto.publishedAt || new Date().toISOString(),
            file
        )
        return document
    }

    @Roles("ADMIN", "EDITOR")
    @Patch(':id/documents/:code')
    @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_FILE_SIZE } }))
    async updateDocument(
        @Param('id') id: string,
        @Param('code') code: string,
        @Body() dto: UpdateDocumentDto,
        @CurrentUser() user: SafeUser,
        @UploadedFile() file: Express.Multer.File 
    ) {
        const item = await this.typeService.findById(id)
        if (!item) throw new NotFoundException("El item no existe")

        if (file) {
            validateSpecialFile(file)
        }

        return this.typeService.updateDocument(
            item.id,
            code,
            user.id,
            dto.name,
            dto.code,
            dto.version,
            dto.publishedAt,
            file
        )
    }

    @Roles('ADMIN', 'EDITOR')
    @Patch(':id')
    async update(
        @Param('id') id: string,
        @Body('name') name?: string
    ) {
        return this.typeService.update(id, name)
    }

    @Roles('ADMIN', 'EDITOR')
    @Delete(':id')    
    async softDelete(@Param('id') id: string) {
        await this.typeService.softDelete(id);
        return { message: 'Elemento eliminado' };
    }

}
