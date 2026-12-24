import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { createReadStream } from 'fs';
import { mkdir, rm, stat, writeFile } from 'fs/promises';
import { join, resolve } from 'path';
import { PrismaService } from '../../common/database/prisma.service.js';
import { rethrow } from '../../common/utils/logging.js';
import { CreateSystemImageDto, SystemImageResponseDto, UpdateSystemImageDto } from './dto/system-image.dto.js';
import { SystemResponseDto } from './dto/system-response.dto.js';

export interface UploadedImage {
  size: number;
  buffer: Buffer;
}

const IMAGE_NOT_FOUND = 'Imagem não encontrada';
const SYSTEM_NOT_FOUND = 'Sistema não encontrado';
const INVALID_IMAGE = 'Envie uma imagem JPG, PNG ou WebP';

const CONTENT_TYPES = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' } as const;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const JPG_SIGNATURE = Buffer.from([0xff, 0xd8, 0xff]);

/** O tipo é definido pelo conteúdo, não pelo nome enviado. */
function detectExtension(data: Buffer): keyof typeof CONTENT_TYPES | null {
  if (data.subarray(0, 3).equals(JPG_SIGNATURE)) return 'jpg';
  if (data.subarray(0, 8).equals(PNG_SIGNATURE)) return 'png';
  if (data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}

@Injectable()
export class SystemImagesService {
  private readonly logger = new Logger(SystemImagesService.name);
  private readonly root: string;

  constructor(
    private readonly prisma: PrismaService,
    config: ConfigService,
  ) {
    this.root = resolve(config.getOrThrow<string>('UPLOAD_DIR'));
  }

  async create(systemId: number, dto: CreateSystemImageDto, file: UploadedImage | undefined, actor: string) {
    try {
      const system = await this.prisma.client.system.findUnique({ where: { id: systemId }, select: { id: true } });

      if (!system) {
        this.logger.warn(`Sistema não encontrado (actor=${actor}, id=${systemId})`);
        throw new NotFoundException(SYSTEM_NOT_FOUND);
      }

      const extension = file ? detectExtension(file.buffer) : null;

      if (!file || !extension) {
        this.logger.warn(`Imagem inválida (actor=${actor}, id=${systemId})`);
        throw new BadRequestException(INVALID_IMAGE);
      }

      const fileName = `${randomUUID()}.${extension}`;
      await mkdir(this.root, { recursive: true });
      await writeFile(join(this.root, fileName), file.buffer);

      try {
        const image = await this.prisma.client.$transaction(async (tx) => {
          if (dto.isCover) await tx.systemImage.updateMany({ where: { systemId }, data: { isCover: false } });

          return tx.systemImage.create({
            data: { systemId, fileName, alt: dto.alt, sortOrder: dto.sortOrder, isCover: dto.isCover },
          });
        });

        this.logger.log(`Imagem adicionada (actor=${actor}, id=${image.id})`);
        return new SystemImageResponseDto(image);
      } catch (error) {
        await this.removeFiles([fileName]);
        throw error;
      }
    } catch (error) {
      rethrow(this.logger, error, `Falha ao adicionar imagem (actor=${actor}, sistema=${systemId})`);
    }
  }

  async update(systemId: number, id: number, dto: UpdateSystemImageDto, actor: string) {
    try {
      await this.findOrFail(systemId, id);

      const image = await this.prisma.client.$transaction(async (tx) => {
        if (dto.isCover) await tx.systemImage.updateMany({ where: { systemId }, data: { isCover: false } });

        return tx.systemImage.update({
          where: { id },
          data: { alt: dto.alt, sortOrder: dto.sortOrder, isCover: dto.isCover },
        });
      });

      this.logger.log(`Imagem editada (actor=${actor}, id=${id})`);
      return new SystemImageResponseDto(image);
    } catch (error) {
      rethrow(this.logger, error, `Falha ao editar imagem (actor=${actor}, id=${id})`);
    }
  }

  async remove(systemId: number, id: number, actor: string): Promise<void> {
    try {
      const image = await this.findOrFail(systemId, id);

      await this.prisma.client.systemImage.delete({ where: { id } });
      await this.removeFiles([image.fileName]);

      this.logger.log(`Imagem excluída (actor=${actor}, id=${id})`);
    } catch (error) {
      rethrow(this.logger, error, `Falha ao excluir imagem (actor=${actor}, id=${id})`);
    }
  }

  async setLogo(systemId: number, file: UploadedImage | undefined, actor: string) {
    try {
      const current = await this.findSystem(systemId);
      const extension = file ? detectExtension(file.buffer) : null;

      if (!file || !extension) {
        this.logger.warn(`Logo inválido (actor=${actor}, id=${systemId})`);
        throw new BadRequestException(INVALID_IMAGE);
      }

      const fileName = `${randomUUID()}.${extension}`;
      await mkdir(this.root, { recursive: true });
      await writeFile(join(this.root, fileName), file.buffer);

      const system = await this.prisma.client.system.update({
        where: { id: systemId },
        data: { logoFile: fileName },
        include: { images: true },
      });
      if (current.logoFile) await this.removeFiles([current.logoFile]);

      this.logger.log(`Logo atualizado (actor=${actor}, id=${systemId})`);
      return new SystemResponseDto(system);
    } catch (error) {
      rethrow(this.logger, error, `Falha ao salvar logo (actor=${actor}, id=${systemId})`);
    }
  }

  async removeLogo(systemId: number, actor: string): Promise<void> {
    try {
      const current = await this.findSystem(systemId);
      if (!current.logoFile) return;

      await this.prisma.client.system.update({ where: { id: systemId }, data: { logoFile: null } });
      await this.removeFiles([current.logoFile]);
      this.logger.log(`Logo removido (actor=${actor}, id=${systemId})`);
    } catch (error) {
      rethrow(this.logger, error, `Falha ao remover logo (actor=${actor}, id=${systemId})`);
    }
  }

  private async findSystem(id: number) {
    const system = await this.prisma.client.system.findUnique({ where: { id }, select: { logoFile: true } });

    if (!system) {
      this.logger.warn(`Sistema não encontrado (id=${id})`);
      throw new NotFoundException(SYSTEM_NOT_FOUND);
    }

    return system;
  }

  async open(fileName: string) {
    const image = await this.prisma.client.systemImage.findUnique({ where: { fileName } });
    const logo = image ? null : await this.prisma.client.system.findFirst({ where: { logoFile: fileName } });
    const storedName = image?.fileName ?? logo?.logoFile;
    if (!storedName) throw new NotFoundException(IMAGE_NOT_FOUND);

    const path = join(this.root, storedName);
    const info = await stat(path).catch(() => null);
    if (!info) throw new NotFoundException(IMAGE_NOT_FOUND);

    const extension = storedName.split('.').pop() as keyof typeof CONTENT_TYPES;

    return { stream: createReadStream(path), type: CONTENT_TYPES[extension], length: info.size };
  }

  async removeFiles(fileNames: string[]): Promise<void> {
    for (const fileName of fileNames) {
      await rm(join(this.root, fileName), { force: true });
    }
  }

  private async findOrFail(systemId: number, id: number) {
    const image = await this.prisma.client.systemImage.findFirst({ where: { id, systemId } });

    if (!image) {
      this.logger.warn(`Imagem não encontrada (id=${id})`);
      throw new NotFoundException(IMAGE_NOT_FOUND);
    }

    return image;
  }
}
