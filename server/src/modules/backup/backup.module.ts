import { Module } from '@nestjs/common';
import { LicensingModule } from '../licensing/licensing.module.js';
import { BackupController } from './backup.controller.js';
import { BackupService } from './backup.service.js';
import { LicenseBackupsController } from './license-backups.controller.js';

@Module({
  imports: [LicensingModule],
  controllers: [BackupController, LicenseBackupsController],
  providers: [BackupService],
})
export class BackupModule {}