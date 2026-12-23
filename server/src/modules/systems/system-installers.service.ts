import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomUUID } from 'crypto';
import { createReadStream } from 'fs';
import { mkdir, open, rename, rm, stat } from 'fs/promises';
import { join, resolve } from 'path';
import { PrismaService } from '../../common/database/prisma.service.js';
import { rethrow } from '../../common/utils/logging.js';
import { SystemInstallerResponseDto, UploadInstallerDto } from './dto/system-installer.dto.js';

export interface UploadedInstaller {
  originalname: string;
  path: string;
  size: number;
}

const SYSTEM_NOT_FOUND = 'Sistema não encontrado';
const INSTALLER_NOT_FOUND = 'Instalador não encontrado';
const INVALID_ZIP = 'Envie um arquivo .zip válido';
const ZIP_SIGNATURE = Buffer.from([0x50, 0x4b, 0x03, 0x04]);

/** O multer entrega o nome em latin1. */
function sanitizeName(originalName: string): string {
  return Buffer.from(originalName, 'latin1')
    .toString('utf8')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\.zip$/, '')
    .replace(/[^a-z0-9._-]+/g, '-')
    .slice(0, 150)
    .concat('.zip');
}

async function isZip(path: string): Promise<boolean> {
  const handle = await open(path, 'r');

  try {
    const header = Buffer.alloc(4);
    await handle.read(header, 0, 4, 0);
    return header.equals(ZIP_SIGNATURE);
  } finally {
    await handle.close();
  }
}

async function hashFile(path: string): Promise<string> {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(path)) hash.update(chunk as Buffer);
  return hash.digest('hex');
}

@Injectable()
export class SystemInstallersService {
  private readonly logger = new Logger(SystemInstallersService.name);
  private readonly root: string;

  constructor(
    private readonly prisma: PrismaService,
    config: ConfigService,
  ) {
    this.root = resolve(config.getOrThrow<string>('UPLOAD_DIR'), 'installers');
  }

  async findAll(systemId: number): Promise<SystemInstallerResponseDto[]> {
    await this.assertSystemExists(systemId);

    const rows = await this.prisma.client.systemInstaller.findMany({
      where: { systemId },
      orderBy: { name: 'asc' },
    });

    return rows.map((row) => new SystemInstallerResponseDto(row));
  }

  async upload(systemId: number, dto: UploadInstallerDto, file: UploadedInstaller | undefined, actor: string) {
    try {
      await this.assertSystemExists(systemId);

      if (!file || !file.originalname.toLowerCase().endsWith('.zip') || !(await isZip(file.path))) {
        this.logger.warn(`Instalador inválido (actor=${actor}, sistema=${systemId})`);
        throw new BadRequestException(INVALID_ZIP);
      }

      const name = sanitizeName(file.originalname);
      const storedName = `${randomUUID()}.zip`;
      const sha256 = await hashFile(file.path);
      const previous = await this.prisma.client.systemInstaller.findUnique({
        where: { systemId_name: { systemId, name } },
        select: { storedName: true },
      });

      await mkdir(this.directory(systemId), { recursive: true });
      await rename(file.path, join(this.directory(systemId), storedName));

      const data = { storedName, sha256, size: file.size, version: dto.version ?? null };
      let installer;

      try {
        installer = await this.prisma.client.systemInstaller.upsert({
          where: { systemId_name: { systemId, name } },
          create: { systemId, name, ...data },
          update: data,
        });
      } catch (error) {
        await this.removeFile(systemId, storedName);
        throw error;
      }

      if (previous) await this.removeFile(systemId, previous.storedName);

      this.logger.log(`Instalador enviado (actor=${actor}, id=${installer.id})`);
      return new SystemInstallerResponseDto(installer);
    } catch (error) {
      rethrow(this.logger, error, `Falha ao enviar instalador (actor=${actor}, sistema=${systemId})`);
    }
  }

  async download(systemId: number, id: number, actor: string) {
    const installer = await this.findOrFail(systemId, id);
    const path = join(this.directory(systemId), installer.storedName);
    const info = await stat(path).catch(() => null);

    if (!info) {
      this.logger.warn(`Arquivo do instalador ausente (actor=${actor}, id=${id})`);
      throw new NotFoundException(INSTALLER_NOT_FOUND);
    }

    this.logger.log(`Instalador baixado (actor=${actor}, id=${id})`);
    return { name: installer.name, size: info.size, stream: createReadStream(path) };
  }

  async remove(systemId: number, id: number, actor: string): Promise<void> {
    try {
      const installer = await this.findOrFail(systemId, id);

      await this.prisma.client.systemInstaller.delete({ where: { id } });
      await this.removeFile(systemId, installer.storedName);

      this.logger.log(`Instalador excluído (actor=${actor}, id=${id})`);
    } catch (error) {
      rethrow(this.logger, error, `Falha ao excluir instalador (actor=${actor}, id=${id})`);
    }
  }

  async removeDirectory(systemId: number): Promise<void> {
    await rm(this.directory(systemId), { recursive: true, force: true });
  }

  private directory(systemId: number): string {
    return join(this.root, String(systemId));
  }

  private async removeFile(systemId: number, storedName: string): Promise<void> {
    await rm(join(this.directory(systemId), storedName), { force: true });
  }

  private async assertSystemExists(id: number): Promise<void> {
    const system = await this.prisma.client.system.findUnique({ where: { id }, select: { id: true } });

    if (!system) {
      this.logger.warn(`Sistema não encontrado (id=${id})`);
      throw new NotFoundException(SYSTEM_NOT_FOUND);
    }
  }

  private async findOrFail(systemId: number, id: number) {
    const installer = await this.prisma.client.systemInstaller.findFirst({ where: { id, systemId } });

    if (!installer) {
      this.logger.warn(`Instalador não encontrado (id=${id})`);
      throw new NotFoundException(INSTALLER_NOT_FOUND);
    }

    return installer;
  }
}