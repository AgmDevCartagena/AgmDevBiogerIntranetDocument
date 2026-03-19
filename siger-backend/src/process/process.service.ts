import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma.service';

@Injectable()
export class ProcessService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.process.findMany({
      where: { isActive: true, deletedAt: null },
      select: { name: true, slug: true },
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
}
