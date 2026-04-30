import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { ProcessModule } from './process/process.module';
import { DocumentModule } from './document/document.module';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { RolesGuard } from './auth/guards/roles.guard';
import { CustomThrottlerGuard } from './auth/guards/custom-throttler.guard';
import { ItemsModule } from './items/items.module';
import { ConfigModule } from '@nestjs/config';
import { TypesModule } from './types/types.module';
import { ImagesModule } from './images/images.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([
      { ttl: 600, limit: 10000, name: 'default' },
      { ttl: 400, limit: 5000, name: 'auth' },
    ]),
    AuthModule,
    UsersModule,
    ProcessModule,
    DocumentModule,
    ItemsModule,
    TypesModule,
    ImagesModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_GUARD, useClass: CustomThrottlerGuard },
  ],
})
export class AppModule { }
