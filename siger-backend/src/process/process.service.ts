import { Injectable, NotFoundException } from '@nestjs/common';
import process from 'process';
import { DocumentService } from 'src/document/document.service';
import { PrismaService } from 'src/prisma.service';

const DOCUMENT_SELECT = {
  id: true,
  code: true,
  name: true,
  version: true,
  publishedAt: true,
  fileName: true,
  fileMimeType: true,
  fileSizeBytes: true,
  createdAt: true,
};


@Injectable()
export class ProcessService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly docsService: DocumentService
  ) { }

  async findAll() {
    return this.prisma.process.findMany({
      where: { isActive: true, deletedAt: null },
      select: {
        id: true,
        name: true,
        slug: true,
        items: {
          where: { isActive: true, deletedAt: null },
          select: {
            title: true
          }
        }
      },
      orderBy: { name: 'asc' },
    });
  }

  async findBySlug(slug: string) {
    const process = await this.prisma.process.findUnique({
      where: { slug, isActive: true, deletedAt: null },
      include: {
        items: {
          where: { isActive: true, deletedAt: null },
          select: {
            id: true,
            title: true,
            slug: true,
            documents: {
              where: { isActive: true, deletedAt: null },
              select: DOCUMENT_SELECT,
              orderBy: { publishedAt: 'desc' }
            },
            typeItemProcesses: {
              where: { isActive: true, deletedAt: null },
              select: {
                id: true,
                name: true,
                typeItems: {
                  where: { isActive: true, deletedAt: null },
                  select: DOCUMENT_SELECT,
                  orderBy: { publishedAt: 'desc' }
                }
              }
            }
          }
        },
        documents: {
          where: { isActive: true, deletedAt: null },
          select: DOCUMENT_SELECT,
          orderBy: { publishedAt: 'desc' }
        },
        images: {
          select: {
            id: true,
            fileUrl: true,
            fileName: true,
            fileMimeType: true,
            fileSizeBytes: true,
          }
        }
      },
    });

    if (!process) throw new NotFoundException('Proceso no encontrado');
    return process;
  }

  async findById(id: string) {
    const process = await this.prisma.process.findUnique({
      where: { id, isActive: true, deletedAt: null },
    });
    if (!process) throw new NotFoundException('Proceso no encontrado');
    return process;
  }

  async findProcessBySlugWithoutItems(slug: string) {
    const process = await this.prisma.process.findUnique({
      where: { slug, isActive: true, deletedAt: null },
    });
    if (!process) throw new NotFoundException('Proceso no encontrado');
    return process;
  }

  async createDocument(
    processId: string,
    userId: string,
    name: string,
    file: Express.Multer.File,
  ) {
    return this.docsService.createForProcess(processId, userId, name, file);
  }

  async updateDocument(
    processId: string,
    code: string,
    userId: string,
    name?: string,
    newCode?: string,
    version?: string,
    publishedAt?: string,
    file?: Express.Multer.File
  ) {
    return this.docsService.updateForProcess(processId, code, userId, name, newCode, version, publishedAt, file);
  }
}
