import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { DocumentService } from 'src/document/document.service';
import { PrismaService } from 'src/prisma.service';

@Injectable()
export class ItemsService {
    private logger = new Logger()

    constructor(
        private readonly prisma: PrismaService,
        private readonly documentService: DocumentService,
    ) { }


    async findAll(slug: string) {
        const process = await this.prisma.process.findUnique({
            where: {
                slug, isActive: true, deletedAt: null
            }
        })

        if (!process) throw new NotFoundException('Proceso no encontrado');

        return this.prisma.processItem.findMany({
            where: {
                processId: process.id,
                isActive: true,
            },
            select: {
                id: true,
                title: true,
                slug: true,
                url: true,
                documents: {
                    where: { isActive: true, deletedAt: null },
                    select: {
                        id: true,
                        code: true,
                        name: true,
                        version: true,
                        publishedAt: true,
                        fileUrl: true,
                        fileMimeType: true,
                        fileName: true,
                        fileSizeBytes: true,
                        createdAt: true,
                    }
                },
                typeItemProcesses: {
                    where: { isActive: true, deletedAt: null },
                    select: {
                        id: true,
                        name: true,
                        typeItems: {
                            where: { isActive: true, deletedAt: null },
                            select: {
                                id: true,
                                code: true,
                                name: true,
                                version: true,
                                publishedAt: true,
                                fileUrl: true,
                                fileMimeType: true,
                                fileName: true,
                                fileSizeBytes: true,
                                createdAt: true,
                            }
                        }
                    }
                }
            }
        })
    }


    async findById(id: string) {
        return this.prisma.processItem.findUnique({
            where: {
                id
            }
        })
    }

    async findBySlug(slug: string) {
        return this.prisma.processItem.findFirst({
            where: {
                slug
            }
        })
    }

    async create(processId: string, title: string, slug: string, url?: string) {
        if (!processId || !title || !slug) {
            throw new BadRequestException('processId, title and slug are required');
        }

        return this.prisma.processItem.create({
            data: {
                title,
                slug,
                url: url || null,
                process: {
                    connect: { id: processId }
                }
            }
        })
    }

    async update(id: string, title?: string, slug?: string, url?: string) {
        if (!id) {
            throw new BadRequestException('id is required');
        }
        const itemFind = await this.findById(id);
        if (!itemFind) throw new NotFoundException('Item not found');

        return this.prisma.processItem.update({
            where: {
                id
            },
            data: {
                ...(title && { title }),
                ...(slug && { slug }),
                ...(url !== undefined && { url: url || null })
            }
        })
    }


    async softDelete(id: string) {
        if (!id) {
            throw new BadRequestException('id is required');
        }
        const itemFind = await this.findById(id);
        if (!itemFind) throw new NotFoundException('Item not found');


        return this.prisma.processItem.update({
            where: {
                id
            },
            data: {
                isActive: false,
                deletedAt: new Date()
            }
        })
    }

    async createDocument(
        itemId: string,
        userId: string,
        name: string,
        code: string,
        version: string,
        publishedAt: string,
        file: Express.Multer.File,

    ) {
        return this.documentService.create(itemId, userId, name, code, version, publishedAt, file);
    }

    async updateDocument(
        itemId: string,
        code: string,
        userId: string,
        name?: string,
        newCode?: string,
        version?: string,
        publishedAt?: string,
        file?: Express.Multer.File,
    ) {
        return this.documentService.update(itemId, code, userId, name, newCode, version, publishedAt, file);
    }
}
