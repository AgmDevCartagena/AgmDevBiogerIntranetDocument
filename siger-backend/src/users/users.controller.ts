import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  ConflictException,
} from '@nestjs/common';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Roles('ADMIN')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  async findAll() {
    const users = await this.usersService.users({
      orderBy: { createdAt: 'desc' },
    });
    return users.map(({ passwordHash, ...u }) => u);
  }

  @Post()
  async create(@Body() dto: CreateUserDto) {
    const existing = await this.usersService.findByEmail(dto.email);
    if (existing) throw new ConflictException('El correo ya está registrado');

    const passwordHash = await this.usersService.hashPassword(dto.password);
    const user = await this.usersService.createUser({
      email: dto.email,
      name: dto.name.trim(),
      passwordHash,
      role: dto.role,
    });
    const { passwordHash: _, ...result } = user;
    return result;
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() dto: UpdateUserDto) {
    const data: Record<string, unknown> = {};
    if (dto.name) data.name = dto.name.trim();
    if (dto.email) data.email = dto.email;
    if (dto.role) data.role = dto.role;
    if (dto.password)
      data.passwordHash = await this.usersService.hashPassword(dto.password);

    const user = await this.usersService.updateUser({ where: { id }, data });
    const { passwordHash: _, ...result } = user;
    return result;
  }
}
