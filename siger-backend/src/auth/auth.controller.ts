import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { Public } from './decorators/public.decorator';
import { CurrentUser } from './decorators/current-user.decorator';
import type { SafeUser } from './decorators/current-user.decorator';
import { RefreshTokenDto } from './dto/refresh.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Throttle({ auth: { ttl: 900000, limit: 5 } })
  @Post('login')
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { accessToken, refreshToken, user } =
      await this.authService.login(dto.email, dto.password);
    this.setAccessCookie(res, accessToken);
    this.setRefreshCookie(res, refreshToken);
    return { user };
  }

  @Public()
  @Throttle({ auth: { ttl: 900000, limit: 5 } })
  @Post('refresh')
  async refresh(
    @Body() dto: RefreshTokenDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const token =
      dto.refreshToken ?? (req.cookies?.refresh_token as string | undefined);
    if (!token) {
      throw new UnauthorizedException();
    }

    const { accessToken, refreshToken, user } =
      await this.authService.refresh(token);
    this.setAccessCookie(res, accessToken);
    this.setRefreshCookie(res, refreshToken);
    return { user };
  }

  @Get('me')
  async me(@CurrentUser() user: SafeUser) {
    return this.authService.getProfile(user.id);
  }

  @Post('logout')
  async logout(
    @CurrentUser() user: SafeUser,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const refreshToken = req.cookies?.refresh_token as string | undefined;
    const accessToken = this.extractAccessToken(req);
    await this.authService.logout(user.id, accessToken, refreshToken);
    res.clearCookie('access_token', { path: '/' });
    res.clearCookie('refresh_token', { path: '/' });
    return { message: 'Sesión cerrada' };
  }

  private setAccessCookie(res: Response, accessToken: string) {
    const rawMaxAge = Number(process.env.JWT_ACCESS_EXPIRES_IN);
    const maxAgeSeconds = Number.isFinite(rawMaxAge) ? rawMaxAge : 900;
    const isProduction = process.env.NODE_ENV === 'production';
    res.cookie('access_token', accessToken, {
      httpOnly: true,
      sameSite: isProduction ? 'none' : 'lax',
      secure: isProduction,
      path: '/',
      maxAge: maxAgeSeconds * 1000,
    });
  }

  private setRefreshCookie(res: Response, refreshToken: string) {
    const rawMaxAge = Number(process.env.JWT_REFRESH_EXPIRES_IN);
    const maxAgeSeconds = Number.isFinite(rawMaxAge) ? rawMaxAge : 604800;
    const isProduction = process.env.NODE_ENV === 'production';
    res.cookie('refresh_token', refreshToken, {
      httpOnly: true,
      sameSite: isProduction ? 'none' : 'lax',
      secure: isProduction,
      path: '/',
      maxAge: maxAgeSeconds * 1000,
    });
  }

  private extractAccessToken(req: Request): string | undefined {
    const cookieToken = req.cookies?.access_token as string | undefined;
    if (cookieToken) return cookieToken;

    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) return undefined;
    return header.slice(7);
  }
}
