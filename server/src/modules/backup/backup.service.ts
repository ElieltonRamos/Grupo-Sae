import { BadRequestException, ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { createReadStream } from 'fs';
import { mkdir, readdir, rename, rm, stat, writeFile } from 'fs/promises';
import { join, resolve } from 'path';
import { PrismaService } from '../../common/database/prisma.service.js';
import { toDateOnly } from '../../common/utils/date-utils.js';
import { rethrow } from '../../common/utils/logging.js';
import { LicenseRequestDto } from '../licensing/dto/license-request.dto.js';
import { LicensingService } from '../licensing/licensing.service.js';
import { BackupResponseDto } from './dto/backup-response.dto.js';

export interface UploadedBackup {
  originalname: string;
  size: number;
  buffer: Buffer;
}

const EXTENSION = '.sql.gz.enc';
const FILE_PATTERN = /^[a-z0-9-]+_[a-z0-9-]+_(\d{4}-\d{2}-\d{2})\.sql\.gz\.enc$/;
const RETENTION = 3;

const LICENSE_INACTIVE = 'Licença inativa';
const LICENSE_NOT_FOUND = 'Licença não encontrada';
const BACKUP_NOT_FOUND = 'Backup não encontrado';
const INVALID_FILE = 'Envie um arquivo .sql.gz.enc não vazio';

const slug = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 80)
    .replace(/^-+|-+$/g, '') || 'cliente';

@Injectable()
export class BackupService {
  private readonly logger = new Logger(BackupService.name);
  private readonly root: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly licensingService: LicensingService,
    config: ConfigService,
  ) {
    this.root = resolve(config.getOrThrow<string>('BACKUP_DIR'));
  }

  async upload(dto: LicenseRequestDto, file: UploadedBackup | undefined): Promise<BackupResponseDto> {
    try {
      const { customer, license } = await this.licensingService.authenticate(dto);
      const actor = `cliente:${customer.id}`;

      if (!license.active) {
        this.logger.warn(`Backup negado: licença inativa (actor=${actor}, id=${license.id})`);
        throw new ForbiddenException(LICENSE_INACTIVE);
      }

      if (!file || file.size === 0 || !file.originalname.toLowerCase().endsWith(EXTENSION)) {
        this.logger.warn(`Backup negado: arquivo inválido (actor=${actor}, id=${license.id})`);
        throw new BadRequestException(INVALID_FILE);
      }

      const date = toDateOnly(new Date());
      const fileName = `${slug(customer.name)}_${license.system.code}_${date}${EXTENSION}`;
      const directory = this.directory(license.id);
      const target = join(directory, fileName);
      const temporary = join(directory, `${randomUUID()}.tmp`);

      await mkdir(directory, { recursive: true });

      try {
        await writeFile(temporary, file.buffer);
        await rename(temporary, target);
      } finally {
        await rm(temporary, { force: true });
      }

      await this.prune(license.id, fileName, date);

      this.logger.log(`Backup recebido (actor=${actor}, id=${license.id})`);
      return new BackupResponseDto(fileName, date, file.size, new Date());
    } catch (error) {
      rethrow(this.logger, error, 'Falha ao receber backup');
    }
  }

  async findAll(licenseId: number): Promise<BackupResponseDto[]> {
    await this.assertLicenseExists(licenseId);
    return this.list(licenseId);
  }

  async download(licenseId: number, fileName: string, actor: string) {
    const backup = (await this.findAll(licenseId)).find((item) => item.fileName === fileName);

    if (!backup) {
      this.logger.warn(`Backup não encontrado (actor=${actor}, id=${licenseId})`);
      throw new NotFoundException(BACKUP_NOT_FOUND);
    }

    this.logger.log(`Backup baixado (actor=${actor}, id=${licenseId})`);

    return {
      fileName: backup.fileName,
      size: backup.size,
      stream: createReadStream(join(this.directory(licenseId), backup.fileName)),
    };
  }

  private directory(licenseId: number): string {
    return join(this.root, String(licenseId));
  }

  private async list(licenseId: number): Promise<BackupResponseDto[]> {
    const directory = this.directory(licenseId);
    let names: string[];

    try {
      names = await readdir(directory);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
      throw error;
    }

    const backups = await Promise.all(
      names.map(async (name) => {
        const date = FILE_PATTERN.exec(name)?.[1];
        if (!date) return null;

        const info = await stat(join(directory, name));
        return new BackupResponseDto(name, date, info.size, info.mtime);
      }),
    );

    return backups.filter((item) => item !== null).sort((a, b) => b.date.localeCompare(a.date));
  }

  /** Remove o envio anterior do mesmo dia e mantém os mais recentes. */
  private async prune(licenseId: number, currentName: string, date: string): Promise<void> {
    const all = await this.list(licenseId);
    const sameDay = all.filter((item) => item.date === date && item.fileName !== currentName);
    const expired = all.filter((item) => !sameDay.includes(item)).slice(RETENTION);

    for (const item of [...sameDay, ...expired]) {
      await rm(join(this.directory(licenseId), item.fileName), { force: true });
    }
  }

  private async assertLicenseExists(id: number): Promise<void> {
    const license = await this.prisma.client.license.findUnique({ where: { id }, select: { id: true } });

    if (!license) {
      this.logger.warn(`Licença não encontrada (id=${id})`);
      throw new NotFoundException(LICENSE_NOT_FOUND);
    }
  }
}