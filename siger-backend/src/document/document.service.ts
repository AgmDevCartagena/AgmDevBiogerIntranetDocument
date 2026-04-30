import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import 'multer';
import { PrismaService } from 'src/prisma.service';
import { randomUUID } from 'crypto';
import { extname } from 'path';
import { StorageService } from './storage/storage.service';
import { QueryMode } from 'generated/prisma/internal/prismaNamespace';

const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100 MB
const ALLOWED_MIME_TYPES = [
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

@Injectable()
export class DocumentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) { }

  async findByProcess(itemId: string) {
    return this.prisma.document.findMany({
      where: { processItemId: itemId, isActive: true, deletedAt: null },
      select: {
        id: true,
        code: true,
        name: true,
        version: true,
        publishedAt: true,
        fileName: true,
        fileMimeType: true,
        fileSizeBytes: true,
      },
      orderBy: { code: 'asc' },
    });
  }

  async findByTypeItem(typeItemId: string) {
    return this.prisma.document.findMany({
      where: { typeItemProcessId: typeItemId, isActive: true, deletedAt: null },
      select: {
        id: true,
        code: true,
        name: true,
        version: true,
        publishedAt: true,
        fileName: true,
        fileMimeType: true,
        fileSizeBytes: true,
      },
      orderBy: { code: 'asc' },
    });
  }

  async findByCode(processItemId: string, code: string) {
    const doc = await this.prisma.document.findFirst({
      where: { processItemId, code, isActive: true, deletedAt: null },
    });
    if (!doc) throw new NotFoundException('Documento no encontrado');
    return doc;
  }

  async findByCodeForProcess(processId: string, code: string) {
    const doc = await this.prisma.document.findFirst({
      where: {
        processId,
        code,
        isActive: true,
        deletedAt: null,
      }
    })

    if (!doc) throw new NotFoundException('Documento no encontrado');
    return doc;
  }

  async findByCodeForType(typeItemProcessId: string, code: string) {
    const doc = await this.prisma.document.findFirst({
      where: { typeItemProcessId, code, isActive: true, deletedAt: null },
    });
    if (!doc) throw new NotFoundException('Documento no encontrado');
    return doc;
  }

  async findById(id: string) {
    const doc = await this.prisma.document.findUnique({
      where: { id, isActive: true, deletedAt: null },
    });
    if (!doc) throw new NotFoundException('Documento no encontrado');
    return doc;
  }

  async createForProcess(
    processId: string,
    uploadedById: string,
    name: string,
    file: Express.Multer.File,
  ) {
    this.validateFile(file);

    const process = await this.prisma.process.findUnique({
      where: { id: processId },
      select: { name: true },
    });
    if (!process) throw new NotFoundException('Proceso no encontrado');
    const code = await this.generateCode({ processId });
    const version = '1.0';
    const fileUrl = await this.saveFile({
      processName: process.name,
      documentName: name,
      version: version,
      file,
    })

    return this.prisma.document.create({
      data: {
        code,
        name,
        version,
        publishedAt: new Date(),
        fileUrl,
        fileName: file.originalname,
        fileMimeType: file.mimetype,
        fileSizeBytes: file.size,
        uploadedById,
        processId,
      }
    })
  }

  async updateForProcess(
    processId: string,
    code: string,
    uploadedById: string,
    name?: string,
    newCode?: string,
    version?: string,
    publishedAt?: string,
    file?: Express.Multer.File,
  ) {
    const doc = await this.findByCodeForProcess(processId, code)
    const process = await this.prisma.process.findUnique({
      where: { id: processId },
      select: { name: true }
    })
    if (!process) throw new NotFoundException('Proceso no encontrado');
    return this.handleUpdate(doc, process.name, uploadedById, name, newCode, version, publishedAt, file);
  }

  async create(
    processItemId: string,
    uploadedById: string,
    name: string,
    code: string,
    version: string,
    publishedAt: string,
    file: Express.Multer.File,
  ) {
    this.validateFile(file);

    const itemProcess = await this.prisma.processItem.findUnique({
      where: { id: processItemId },
      select: { title: true },
    });
    if (!itemProcess) throw new NotFoundException('Elemento de proceso no encontrado');

    const fileUrl = await this.saveFile({
      processName: itemProcess.title,
      documentName: name,
      version,
      file,
    });

    return this.prisma.document.create({
      data: {
        code,
        name,
        version,
        publishedAt: new Date(publishedAt),
        fileUrl,
        fileName: file.originalname,
        fileMimeType: file.mimetype,
        fileSizeBytes: file.size,
        uploadedById,
        processItemId,
      },
    });
  }

  async createForType(
    typeItemProcessId: string,
    uploadedById: string,
    name: string,
    code: string,
    version: string,
    publishedAt: string,
    file: Express.Multer.File,
  ) {
    this.validateFile(file);

    const typeProcess = await this.prisma.typeItemProcess.findUnique({
      where: { id: typeItemProcessId },
      select: { name: true },
    });
    if (!typeProcess) throw new NotFoundException('Elemento de tipo no encontrado');

    const fileUrl = await this.saveFile({
      processName: typeProcess.name,
      documentName: name,
      version,
      file,
    });

    return this.prisma.document.create({
      data: {
        code,
        name,
        version,
        publishedAt: new Date(publishedAt),
        fileUrl,
        fileName: file.originalname,
        fileMimeType: file.mimetype,
        fileSizeBytes: file.size,
        uploadedById,
        typeItemProcessId,
      },
    });
  }

  async update(
    processItemId: string,
    code: string,
    uploadedById: string,
    name?: string,
    newCode?: string,
    version?: string,
    publishedAt?: string,
    file?: Express.Multer.File,
  ) {
    const doc = await this.findByCode(processItemId, code);
    const itemProcess = await this.prisma.processItem.findUnique({
      where: { id: processItemId },
      select: { title: true },
    });
    if (!itemProcess) throw new NotFoundException('Elemento de proceso no encontrado');

    return this.handleUpdate(doc, itemProcess.title, uploadedById, name, newCode, version, publishedAt, file);
  }

  async updateForType(
    typeItemProcessId: string,
    code: string,
    uploadedById: string,
    name?: string,
    newCode?: string,
    version?: string,
    publishedAt?: string,
    file?: Express.Multer.File,
  ) {
    const doc = await this.findByCodeForType(typeItemProcessId, code);
    const typeProcess = await this.prisma.typeItemProcess.findUnique({
      where: { id: typeItemProcessId },
      select: { name: true },
    });
    if (!typeProcess) throw new NotFoundException('Elemento de tipo no encontrado');

    return this.handleUpdate(doc, typeProcess.name, uploadedById, name, newCode, version, publishedAt, file);
  }

  private async handleUpdate(
    doc: any,
    processTitle: string,
    uploadedById: string,
    name?: string,
    code?: string,
    version?: string,
    publishedAt?: string,
    file?: Express.Multer.File,
  ) {
    if (file) this.validateFile(file);

    // If file is being replaced, save old version to history
    if (file) {
      const newVersion = version || this.incrementVersion(doc.version);
      const newDocName = name ?? doc.name;
      const newFileUrl = await this.saveFile({
        processName: processTitle,
        documentName: newDocName,
        version: newVersion,
        file,
      });

      await this.prisma.documentHistory.create({
        data: {
          documentId: doc.id,
          version: doc.version,
          fileUrl: doc.fileUrl,
          fileName: doc.fileName,
          fileMimeType: doc.fileMimeType,
          fileSizeBytes: doc.fileSizeBytes,
          changedById: uploadedById,
        },
      });

      return this.prisma.document.update({
        where: { id: doc.id },
        data: {
          ...(name ? { name } : {}),
          ...(code ? { code } : {}),
          ...(version ? { version } : {}),
          publishedAt: publishedAt ? new Date(publishedAt) : doc.publishedAt,
          fileUrl: newFileUrl,
          fileName: file.originalname,
          fileMimeType: file.mimetype,
          fileSizeBytes: file.size,
        },
      });
    }

    // Only name update, no file change
    return this.prisma.document.update({
      where: { id: doc.id },
      data: {
        ...(name ? { name } : {}),
        ...(code ? { code } : {}),
        ...(version ? { version } : {}),
        ...(publishedAt ? { publishedAt: new Date(publishedAt) } : {}),
      },
    });
  }

  async softDelete(id: string) {
    const doc = await this.findById(id);
    return this.prisma.document.update({
      where: { id: doc.id },
      data: { isActive: false, deletedAt: new Date() },
    });
  }

  async getHistory(documentId: string) {
    return this.prisma.documentHistory.findMany({
      where: { documentId },
      orderBy: { changedAt: 'desc' },
      include: { changedBy: { select: { name: true, email: true } } },
    });
  }

  async search(query?: string, processId?: string) {
    return this.prisma.document.findMany({
      where: {
        isActive: true,
        deletedAt: null,
        AND: [
          ...(processId ? [{
            OR: [
              { processId: processId },
              { processItem: { processId: processId } },
              { typeItemProcess: { processItem: { processId: processId } } }
            ]
          }] : []),
          ...(query ? [{
            OR: [
              { name: { contains: query, mode: 'insensitive' as QueryMode } },
              { code: { contains: query, mode: 'insensitive' as QueryMode } },
              {
                processItem: {
                  title: { contains: query, mode: 'insensitive' as QueryMode },
                },
              },
              {
                process: {
                  name: { contains: query, mode: 'insensitive' as QueryMode },
                },
              },
              {
                typeItemProcess: {
                  name: { contains: query, mode: 'insensitive' as QueryMode },
                },
              },
            ],
          }] : [])
        ]
      },
      select: {
        id: true,
        code: true,
        name: true,
        version: true,
        publishedAt: true,
        fileName: true,
        fileMimeType: true,
        fileSizeBytes: true,
        isActive: true,
        deletedAt: true,
        //processItem: { select: { title: true, slug: true } },
      },
      orderBy: { name: 'asc' },
    });
  }

  async getFileStream(fileUrl: string) {
    return this.storage.getFileStream(fileUrl);
  }

  private validateFile(file: Express.Multer.File) {
    if (file.size > MAX_FILE_SIZE)
      throw new BadRequestException(
        'El archivo excede el tamaño máximo de 100 MB',
      );
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype))
      throw new BadRequestException(
        `Tipo de archivo no permitido: ${file.mimetype}`,
      );
  }

  private async saveFile({
    processName,
    documentName,
    version,
    file,
  }: {
    processName: string;
    documentName: string;
    version: string;
    file: Express.Multer.File;
  }): Promise<string> {
    const processFolder = this.toFolderName(processName);
    const documentFolder = this.toFolderName(documentName);
    const extension = extname(file.originalname);
    const storedFileName = `v${version}-${Date.now()}-${randomUUID()}${extension}`;
    const relativePath = `${processFolder}/${documentFolder}/${storedFileName}`;

    return this.storage.saveFile(relativePath, file.buffer, file.mimetype);
  }

  private async generateCode({
    processItemId,
    typeItemProcessId,
    processId,
  }: {
    processItemId?: string;
    typeItemProcessId?: string;
    processId?: string;
  }): Promise<string> {
    const count = await this.prisma.document.count({
      where: {
        OR: [
          ...(processItemId ? [{ processItemId }] : []),
          ...(typeItemProcessId ? [{ typeItemProcessId }] : []),
          ...(processId ? [{ processId }] : []),
        ],
      },
    });
    const num = (count + 1).toString().padStart(3, '0');
    return `DOC-${num}`;
  }

  private incrementVersion(current: string): string {
    const parts = current.split('.');
    const minor = parseInt(parts[1] ?? '0', 10) + 1;
    return `${parts[0]}.${minor}`;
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
