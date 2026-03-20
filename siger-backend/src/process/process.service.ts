import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma.service';

@Injectable()
export class ProcessService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.process.findMany({
      where: { isActive: true, deletedAt: null },
      select: {
        name: true,
        slug: true,
        goal: true,
        responsible: true,
        whenBegin: true,
        whenEnd: true,
        charectirization: true,
      },
      orderBy: { name: 'asc' },
    });
  }

  async findBySlug(slug: string) {
    return this.prisma.process.findUnique({
      where: { slug, isActive: true, deletedAt: null },
      include: {
        documents: {
          where: { isActive: true, deletedAt: null },
          select: {
            id: true,
            code: true,
            name: true,
            process: { select: { name: true } },
            version: true,
            publishedAt: true,
            fileName: true,
            fileMimeType: true,
            fileSizeBytes: true,
          },
          orderBy: { code: 'asc' },
        },
      },
    });
  }

  async modifyBySlug(
    slug: string,
    data: {
      goal?: string;
      responsible?: string;
      whenBegin?: string;
      whenEnd?: string;
      charectirization?: Express.Multer.File;
    },
  ) {
    const process = await this.prisma.process.findUnique({
      where: { slug, isActive: true, deletedAt: null },
    });
    if (!process) throw new NotFoundException('Proceso no encontrado');

    return this.prisma.process.update({
      where: { slug },
      data: {
        goal: data.goal,
        responsible: data.responsible,
        whenBegin: data.whenBegin,
        whenEnd: data.whenEnd,
        charectirization: data.charectirization,
      },
    });
  }
}
