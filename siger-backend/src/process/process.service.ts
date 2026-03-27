import { Injectable, NotFoundException } from '@nestjs/common';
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
};

@Injectable()
export class ProcessService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.process.findMany({
      where: { isActive: true, deletedAt: null },
      select: {
        name: true,
        slug: true,
        objective: { select: DOCUMENT_SELECT },
        characterization: { select: DOCUMENT_SELECT },
        scope: { select: DOCUMENT_SELECT },
        policy: { select: DOCUMENT_SELECT },
      },
      orderBy: { name: 'asc' },
    });
  }

  async findBySlug(slug: string) {
    return this.prisma.process.findUnique({
      where: { slug, isActive: true, deletedAt: null },
      include: {
        objective: { select: DOCUMENT_SELECT },
        characterization: { select: DOCUMENT_SELECT },
        scope: { select: DOCUMENT_SELECT },
        policy: { select: DOCUMENT_SELECT },
        documents: {
          where: { isActive: true, deletedAt: null },
          select: DOCUMENT_SELECT,
          orderBy: { code: 'asc' },
        },
      },
    });
  }

  async setSpecialDocument(
    slug: string,
    relation: 'objectiveId' | 'characterizationId' | 'scopeId' | 'policyId',
    documentId: string,
  ) {
    const process = await this.prisma.process.findUnique({
      where: { slug, isActive: true, deletedAt: null },
    });
    if (!process) throw new NotFoundException('Proceso no encontrado');

    return this.prisma.process.update({
      where: { slug },
      data: { [relation]: documentId },
    });
  }

  async removeSpecialDocument(
    slug: string,
    relation: 'objectiveId' | 'characterizationId' | 'scopeId' | 'policyId',
  ) {
    const process = await this.prisma.process.findUnique({
      where: { slug, isActive: true, deletedAt: null },
    });
    if (!process) throw new NotFoundException('Proceso no encontrado');

    return this.prisma.process.update({
      where: { slug },
      data: { [relation]: null },
    });
  }
}
