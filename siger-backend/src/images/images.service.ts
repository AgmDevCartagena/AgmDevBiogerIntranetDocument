import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { extname } from 'path';
import { PrismaService } from 'src/prisma.service';
import { StorageService } from 'src/document/storage/storage.service';

const MAX_FILE_SIZE = 100 * 1024 * 1024;
const ALLOWED_MIME_TYPES = [
    'image/png',
    'image/jpeg',
    'image/svg+xml',
    'image/webp',
];

@Injectable()
export class ImagesService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly storage: StorageService,
    ) { }

    async findByProcess(processId: string) {
        return this.prisma.imageProcess.findMany({
            where: {
                processId,
                isActive: true,
                deletedAt: null,
            },
            select: {
                id: true,
                fileUrl: true,
                fileName: true,
                fileMimeType: true,
                fileSizeBytes: true,
                processId: true,
            },
            orderBy: { id: 'desc' },
        });
    }

    async createForProcess(processId: string, file: Express.Multer.File) {
        this.validateFile(file);

        const process = await this.prisma.process.findUnique({
            where: { id: processId },
            select: { name: true },
        });

        if (!process) {
            throw new NotFoundException('Proceso no encontrado');
        }

        const fileUrl = await this.saveFile(process.name, file);

        return this.prisma.imageProcess.create({
            data: {
                processId,
                fileUrl,
                fileName: file.originalname,
                fileMimeType: file.mimetype,
                fileSizeBytes: file.size,
            },
        });
    }

    async update(id: string, file?: Express.Multer.File) {
        const image = await this.findById(id);

        if (!file) {
            return image;
        }

        this.validateFile(file);

        const process = await this.prisma.process.findUnique({
            where: { id: image.processId },
            select: { name: true },
        });

        if (!process) {
            throw new NotFoundException('Proceso no encontrado');
        }

        const fileUrl = await this.saveFile(process.name, file);

        return this.prisma.imageProcess.update({
            where: { id: image.id },
            data: {
                fileUrl,
                fileName: file.originalname,
                fileMimeType: file.mimetype,
                fileSizeBytes: file.size,
            },
        });
    }

    async softDelete(id: string) {
        const image = await this.findById(id);

        return this.prisma.imageProcess.update({
            where: { id: image.id },
            data: {
                isActive: false,
                deletedAt: new Date(),
            } as any,
        });
    }

    async findById(id: string) {
        const image = await this.prisma.imageProcess.findUnique({
            where: {
                id,
                isActive: true,
                deletedAt: null,
            } as any,
        });

        if (!image) {
            throw new NotFoundException('Imagen no encontrada');
        }

        return image;
    }

    private validateFile(file: Express.Multer.File) {
        if (file.size > MAX_FILE_SIZE) {
            throw new BadRequestException(
                'El archivo excede el tamaño máximo de 100 MB',
            );
        }

        if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
            throw new BadRequestException(
                `Tipo de archivo no permitido: ${file.mimetype}`,
            );
        }
    }

    private async saveFile(processName: string, file: Express.Multer.File) {
        const processFolder = this.toFolderName(processName);
        const extension = extname(file.originalname);
        const storedFileName = `${Date.now()}-${randomUUID()}${extension}`;
        const relativePath = `${processFolder}/imagenes/${storedFileName}`;

        return this.storage.saveFile(relativePath, file.buffer, file.mimetype);
    }

    private toFolderName(value: string): string {
        const normalized = value
            .normalize('NFKD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '');

        return normalized || 'item';
    }
}
