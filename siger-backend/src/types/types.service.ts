import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma.service';

import { DocumentService } from 'src/document/document.service';

@Injectable()
export class TypesService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly documentService: DocumentService,
    ) { }

    async findAll(slug: string) {
        return await this.prisma.typeItemProcess.findMany({
            where: {
                processItem: {
                    slug: slug
                }
            },
            select: {
                id: true,
                name: true,
                typeItems: {
                    select: {
                        id: true,
                        code: true,
                        name: true,
                        version: true,
                        publishedAt: true,
                        fileName: true,
                        fileMimeType: true,
                        fileSizeBytes: true
                    }
                }
            }

        })
    }

    async findById(id: string) {
        return await this.prisma.typeItemProcess.findUnique({
            where: { id: id },
        })
    }

    async findByName(name: string) {
        return await this.prisma.typeItemProcess.findFirst(
            {
                where: { name: name }
            }
        )
    }


    async create(name: string, itemId: string) {
        if (!name || !itemId) throw new BadRequestException("Falta el nombre o el Identificador")
        return await this.prisma.typeItemProcess.create({
            data: {
                name,
                processItemId: itemId
            }
        })
    }

    async update(id: string, name?: string) {
        const existing = await this.findById(id);

        if (!existing) throw new NotFoundException('type element not found');

        return this.prisma.typeItemProcess.update({
            where: { id },
            data: {
                ...(name && { name })
            }
        })
    }

    async softDelete(id: string) {
        if (!id) {
            throw new BadRequestException('id is required');
        }

        const existing = await this.findById(id);
        if (!existing) throw new NotFoundException('type element not found');

        return this.prisma.typeItemProcess.update({
            where: { id },
            data: {
                isActive: false,
                deletedAt: new Date()
            }
        })
    }

    async createDocument(
        typeId: string,
        userId: string,
        name: string,
        code: string,
        version: string,
        publishedAt: string,
        file: Express.Multer.File,
    ) {
        return this.documentService.createForType(typeId, userId, name, code, version, publishedAt, file);
    }

    async updateDocument(
        typeId: string,
        code: string,
        userId: string,
        name?: string,
        newCode?: string,
        version?: string,
        publishedAt?: string,
        file?: Express.Multer.File,
    ) {
        return this.documentService.updateForType(typeId, code, userId, name, newCode, version, publishedAt, file);
    }

}
