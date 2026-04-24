import 'multer';
import {
  BadRequestException,
  Controller,
  Get,
  NotFoundException,
  Param,
} from '@nestjs/common';
import { Public } from 'src/auth/decorators/public.decorator';
import { ProcessService } from './process.service';



@Controller('processes')
export class ProcessController {
  constructor(
    private readonly processService: ProcessService,
  ) { }

  @Public()
  @Get()
  findAll() {
    return this.processService.findAll();
  }

  @Public()
  @Get(':slug')
  async findBySlug(@Param('slug') slug: string) {
    const process = await this.processService.findBySlug(slug);
    if (!process) throw new NotFoundException('Proceso no encontrado');
    return process;
  }
}
