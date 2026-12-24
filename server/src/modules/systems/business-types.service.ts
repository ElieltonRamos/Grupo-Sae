import { ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/database/prisma.service.js';
import { rethrow } from '../../common/utils/logging.js';
import { BusinessTypeResponseDto, CreateBusinessTypeDto, UpdateBusinessTypeDto } from './dto/business-type.dto.js';

@Injectable()
export class BusinessTypesService {
  private readonly logger = new Logger(BusinessTypesService.name);

  constructor(private readonly prisma: PrismaService) {}

  async findAll(systemId: number): Promise<BusinessTypeResponseDto[]> {
    await this.assertSystemExists(systemId);
    const rows = await this.prisma.client.systemBusinessType.findMany({ where: { systemId }, orderBy: { name: 'asc' } });
    return rows.map((row) => new BusinessTypeResponseDto(row));
  }

  async create(systemId: number, dto: CreateBusinessTypeDto, actor: string) {
    try {
      await this.assertSystemExists(systemId);

      const existing = await this.prisma.client.systemBusinessType.findUnique({
        where: { systemId_code: { systemId, code: dto.code } },
        select: { id: true },
      });
      if (existing) {
        this.logger.warn(`Código de tipo já usado (actor=${actor}, existente=${existing.id})`);
        throw new ConflictException('Já existe um tipo de empresa com este código neste sistema');
      }

      const type = await this.prisma.client.systemBusinessType.create({
        data: { systemId, code: dto.code, name: dto.name },
      });
      this.logger.log(`Tipo de empresa criado (actor=${actor}, id=${type.id})`);
      return new BusinessTypeResponseDto(type);
    } catch (error) {
      rethrow(this.logger, error, `Falha ao criar tipo de empresa (actor=${actor}, sistema=${systemId})`);
    }
  }

  async update(systemId: number, id: number, dto: UpdateBusinessTypeDto, actor: string) {
    try {
      await this.findOrFail(systemId, id);
      const type = await this.prisma.client.systemBusinessType.update({
        where: { id },
        data: { name: dto.name, active: dto.active },
      });
      this.logger.log(`Tipo de empresa editado (actor=${actor}, id=${id})`);
      return new BusinessTypeResponseDto(type);
    } catch (error) {
      rethrow(this.logger, error, `Falha ao editar tipo de empresa (actor=${actor}, id=${id})`);
    }
  }

  async remove(systemId: number, id: number, actor: string): Promise<void> {
    try {
      await this.findOrFail(systemId, id);

      if (await this.prisma.client.systemPlan.count({ where: { businessTypeId: id } })) {
        this.logger.warn(`Exclusão negada: tipo em uso (actor=${actor}, id=${id})`);
        throw new ConflictException('Tipo de empresa usado em planos. Inative-o');
      }

      await this.prisma.client.systemBusinessType.delete({ where: { id } });
      this.logger.log(`Tipo de empresa excluído (actor=${actor}, id=${id})`);
    } catch (error) {
      rethrow(this.logger, error, `Falha ao excluir tipo de empresa (actor=${actor}, id=${id})`);
    }
  }

  private async assertSystemExists(id: number): Promise<void> {
    const system = await this.prisma.client.system.findUnique({ where: { id }, select: { id: true } });
    if (!system) {
      this.logger.warn(`Sistema não encontrado (id=${id})`);
      throw new NotFoundException('Sistema não encontrado');
    }
  }

  private async findOrFail(systemId: number, id: number) {
    const type = await this.prisma.client.systemBusinessType.findFirst({ where: { id, systemId } });
    if (!type) {
      this.logger.warn(`Tipo de empresa não encontrado (id=${id})`);
      throw new NotFoundException('Tipo de empresa não encontrado');
    }
    return type;
  }
}
