import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { BackupSchedulerService } from './common/database/backup-scheduler.service.js';
import { PrismaModule } from './common/database/prisma.module.js';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard.js';
import { RolesGuard } from './common/guards/roles.guard.js';
import { validateEnv } from './common/utils/env.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { BackupModule } from './modules/backup/backup.module.js';
import { CustomersModule } from './modules/customers/customers.module.js';
import { LicensingModule } from './modules/licensing/licensing.module.js';
import { SystemsModule } from './modules/systems/systems.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    ScheduleModule.forRoot(),
    PrismaModule,
    AuthModule,
    BackupModule,
    CustomersModule,
    LicensingModule,
    SystemsModule
  ],
  controllers: [AppController],
  providers: [
    AppService,
    BackupSchedulerService,
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
