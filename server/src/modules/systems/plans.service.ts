import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/database/prisma.service.js';
import { rethrow } from '../../common/utils/logging.js';
import { CreatePlanDto, PlanResponseDto, UpdatePlanDto } from './dto/plan.dto.js';

const PLAN_NOT_FOUND = 'Plano não encontrado';
const SYSTEM_NOT_FOUND = 'Sistema não encontrado';
const NAME_ALREADY_EXISTS = 'Já existe um plano com este nome neste sistema';
const INVALID_BUSINESS_TYPE = 'Tipo de empresa não encontrado ou inativo neste sistema';

const include = { businessType: true } as const;

@Injectable()
export class PlansService {
  private readonly logger = new Logger(PlansService.name);

  constructor(private readonly prisma: PrismaService) {}

  async findAll(systemId: number): Promise<PlanResponseDto[]> {
    await this.assertSystemExists(systemId);
    const rows = await this.prisma.client.systemPlan.findMany({
      where: { systemId },
      orderBy: { price: 'asc' },
      include,
    });
    return rows.map((row) => new PlanResponseDto(row));
  }

  async create(systemId: number, dto: CreatePlanDto, actor: string): Promise<PlanResponseDto> {
    try {
      await this.assertSystemExists(systemId);
      await this.assertNameAvailable(systemId, dto.name, actor);
      if (dto.businessTypeId) await this.assertBusinessType(systemId, dto.businessTypeId, actor);

      const plan = await this.prisma.client.systemPlan.create({
        data: {
          systemId,
          name: dto.name,
          businessTypeId: dto.businessTypeId,
          price: dto.price,
          modules: dto.modules,
        },
        include,
      });

      this.logger.log(`Plano criado (actor=${actor}, id=${plan.id})`);
      return new PlanResponseDto(plan);
    } catch (error) {
      rethrow(this.logger, error, `Falha ao criar plano (actor=${actor}, sistema=${systemId})`);
    }
  }

  async update(systemId: number, id: number, dto: UpdatePlanDto, actor: string): Promise<PlanResponseDto> {
    try {
      const current = await this.findOrFail(systemId, id);

      if (dto.name && dto.name !== current.name) await this.assertNameAvailable(systemId, dto.name, actor, id);
      if (dto.businessTypeId && dto.businessTypeId !== current.businessTypeId) {
        await this.assertBusinessType(systemId, dto.businessTypeId, actor);
      }

      const plan = await this.prisma.client.systemPlan.update({
        where: { id },
        data: {
          name: dto.name,
          businessTypeId: dto.businessTypeId,
          price: dto.price,
          modules: dto.modules,
          active: dto.active,
        },
        include,
      });

      const changed = Object.keys(dto).filter((key) => dto[key as keyof UpdatePlanDto] !== undefined);
      this.logger.log(`Plano editado (actor=${actor}, id=${id}, campos=${changed.join(',')})`);
      return new PlanResponseDto(plan);
    } catch (error) {
      rethrow(this.logger, error, `Falha ao editar plano (actor=${actor}, id=${id})`);
    }
  }

  async remove(systemId: number, id: number, actor: string): Promise<void> {
    try {
      await this.findOrFail(systemId, id);
      if (await this.prisma.client.license.count({ where: { planId: id } })) {
        this.logger.warn(`Exclusão negada: plano em uso (actor=${actor}, id=${id})`);
        throw new ConflictException('Plano usado em licenças. Inative-o');
      }
      await this.prisma.client.systemPlan.delete({ where: { id } });
      this.logger.log(`Plano excluído (actor=${actor}, id=${id})`);
    } catch (error) {
      rethrow(this.logger, error, `Falha ao excluir plano (actor=${actor}, id=${id})`);
    }
  }

  private async assertSystemExists(id: number): Promise<void> {
    const system = await this.prisma.client.system.findUnique({ where: { id }, select: { id: true } });
    if (!system) {
      this.logger.warn(`Sistema não encontrado (id=${id})`);
      throw new NotFoundException(SYSTEM_NOT_FOUND);
    }
  }

  private async assertNameAvailable(systemId: number, name: string, actor: string, ignoreId?: number): Promise<void> {
    const existing = await this.prisma.client.systemPlan.findUnique({
      where: { systemId_name: { systemId, name } },
      select: { id: true },
    });

    if (existing && existing.id !== ignoreId) {
      this.logger.warn(`Nome de plano já usado (actor=${actor}, existente=${existing.id})`);
      throw new ConflictException(NAME_ALREADY_EXISTS);
    }
  }

  private async assertBusinessType(systemId: number, id: number, actor: string): Promise<void> {
    const type = await this.prisma.client.systemBusinessType.findFirst({
      where: { id, systemId, active: true },
      select: { id: true },
    });

    if (!type) {
      this.logger.warn(`Tipo de empresa inválido (actor=${actor}, id=${id})`);
      throw new BadRequestException(INVALID_BUSINESS_TYPE);
    }
  }

  private async findOrFail(systemId: number, id: number) {
    const plan = await this.prisma.client.systemPlan.findFirst({ where: { id, systemId }, include });
    if (!plan) {
      this.logger.warn(`Plano não encontrado (id=${id})`);
      throw new NotFoundException(PLAN_NOT_FOUND);
    }
    return plan;
  }
}
