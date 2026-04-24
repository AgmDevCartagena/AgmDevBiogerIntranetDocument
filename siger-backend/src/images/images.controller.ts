import 'multer';
import {
	BadRequestException,
	Controller,
	Delete,
	Get,
	NotFoundException,
	Param,
	Patch,
	Post,
	Res,
	UploadedFile,
	UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { Public } from 'src/auth/decorators/public.decorator';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { PrismaService } from 'src/prisma.service';
import { StorageService } from 'src/document/storage/storage.service';
import { ImagesService } from './images.service';

const MAX_FILE_SIZE = 100 * 1024 * 1024;

@Controller('images')
export class ImagesController {
	constructor(
		private readonly imagesService: ImagesService,
		private readonly prisma: PrismaService,
		private readonly storage: StorageService,
	) {}

	@Public()
	@Get('processes/:slug')
	async findByProcess(@Param('slug') slug: string) {
		const process = await this.resolveProcess(slug);
		return this.imagesService.findByProcess(process.id);
	}

	@Public()
	@Get(':id/view')
	async view(@Param('id') id: string, @Res() res: Response) {
		const image = await this.imagesService.findById(id);
		const stream = await this.storage.getFileStream(image.fileUrl);
		res.set({
			'Content-Type': image.fileMimeType,
		});
		stream.pipe(res);
	}

	@Roles('ADMIN', 'EDITOR')
	@Post('processes/:slug')
	@UseInterceptors(
		FileInterceptor('file', {
			limits: { fileSize: MAX_FILE_SIZE },
		}),
	)
	async create(
		@Param('slug') slug: string,
		@UploadedFile() file: Express.Multer.File,
	) {
		if (!file) {
			throw new BadRequestException('La imagen es requerida');
		}

		const process = await this.resolveProcess(slug);
		return this.imagesService.createForProcess(process.id, file);
	}

	@Roles('ADMIN', 'EDITOR')
	@Patch(':id')
	@UseInterceptors(
		FileInterceptor('file', {
			limits: { fileSize: MAX_FILE_SIZE },
		}),
	)
	async update(
		@Param('id') id: string,
		@UploadedFile() file: Express.Multer.File | undefined,
	) {
		if (!file) {
			throw new BadRequestException('La imagen es requerida');
		}

		return this.imagesService.update(id, file);
	}

	@Roles('ADMIN')
	@Delete(':id')
	async remove(@Param('id') id: string) {
		await this.imagesService.softDelete(id);
		return { message: 'Imagen eliminada' };
	}

	private async resolveProcess(slug: string) {
		const process = await this.prisma.process.findUnique({
			where: {
				slug,
				isActive: true,
				deletedAt: null,
			},
			select: { id: true },
		});

		if (!process) {
			throw new NotFoundException('Proceso no encontrado');
		}

		return process;
	}
}
