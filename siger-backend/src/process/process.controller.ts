import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Put,
} from '@nestjs/common';
import { Public } from 'src/auth/decorators/public.decorator';
import { ProcessService } from './process.service';

@Public()
@Controller('processes')
export class ProcessController {
  constructor(private readonly processService: ProcessService) {}

  @Get()
  findAll() {
    return this.processService.findAll();
  }

  @Get(':slug')
  async findBySlug(@Param('slug') slug: string) {
    const process = await this.processService.findBySlug(slug);
    if (!process) throw new NotFoundException('Proceso no encontrado');
    return process;
  }

  @Put(':slug')
  async modifyBySlug(
    @Param('slug') slug: string,
    @Body()
    data: {
      goal?: string;
      responsible?: string;
      whenBegin?: string;
      whenEnd?: string;
      charectirization?: Express.Multer.File;
    },
  ) {
    return this.processService.modifyBySlug(slug, data);
  }
}
