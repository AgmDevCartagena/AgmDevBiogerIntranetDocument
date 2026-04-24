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
  constructor(private prisma: PrismaService) { }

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
        }
      },
    });

    if (!process) throw new NotFoundException('Proceso no encontrado');
    return process;
  }
}
