import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron } from '@nestjs/schedule';
import { hasBackupToday, runBackup } from '../scripts/database-backup.js';
import { parseDatabaseUrl } from '../scripts/db-config.js';
import { SYSTEM_ACTOR } from '../utils/logging.js';

@Injectable()
export class BackupSchedulerService implements OnApplicationBootstrap {
  private readonly logger = new Logger(BackupSchedulerService.name);
  private running = false;

  constructor(private readonly config: ConfigService) {}

  onApplicationBootstrap() {
    // Cobre a máquina desligada à meia-noite: se não há backup de hoje, faz agora
    if (!hasBackupToday()) {
      void this.execute('inicialização');
    }
  }

  @Cron('0 0 * * *', { name: 'backup-diario', timeZone: 'America/Sao_Paulo' })
  async scheduled() {
    await this.execute('agendado');
  }

  private async execute(origin: string): Promise<void> {
    if (this.running) {
      this.logger.warn(`Backup ignorado: já em andamento (actor=${SYSTEM_ACTOR}, origem=${origin})`);
      return;
    }

    this.running = true;

    try {
      const file = await runBackup(parseDatabaseUrl(this.config.getOrThrow<string>('DATABASE_URL')));
      this.logger.log(`Backup concluído (actor=${SYSTEM_ACTOR}, origem=${origin}, arquivo=${file})`);
    } catch (error) {
      this.logger.error(
        `Falha no backup (actor=${SYSTEM_ACTOR}, origem=${origin})`,
        error instanceof Error ? error.stack : String(error),
      );
    } finally {
      this.running = false;
    }
  }
}
