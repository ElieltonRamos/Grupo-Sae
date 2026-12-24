import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/database/prisma.service.js';
import { addMonthsSameDay, endOfDay, toDateOnly } from '../../common/utils/date-utils.js';
import { generateLicenseKey } from '../../common/utils/license-key.js';
import { rethrow } from '../../common/utils/logging.js';
import { Prisma } from '../../../generated/prisma/client.js';
import { CreateLicenseDto } from './dto/create-license.dto.js';
import { CustomerLicenseResponseDto } from './dto/customer-license-response.dto.js';
import { CustomerUsageResponseDto } from './dto/customer-usage-response.dto.js';
import { UpdateLicenseDto } from './dto/update-license.dto.js';

const LICENSE_NOT_FOUND = 'Licença não encontrada';
const CUSTOMER_NOT_FOUND = 'Cliente não encontrado';
const SYSTEM_NOT_FOUND = 'Sistema não encontrado';
const SYSTEM_INACTIVE = 'Sistema inativo não aceita novas licenças';
const LICENSE_ALREADY_EXISTS = 'O cliente já possui licença deste sistema';
const LICENSE_STILL_ACTIVE = 'Inative a licença antes de excluir';
const LAST_LICENSE = 'O cliente precisa ter ao menos uma licença';

const include = { system: true, plan: { include: { businessType: true } } } satisfies Prisma.LicenseInclude;

@Injectable()
export class LicensesService {
  private readonly logger = new Logger(LicensesService.name);

  constructor(private readonly prisma: PrismaService) {}

  buildData(dto: CreateLicenseDto) {
    return {
      systemId: dto.systemId,
      planId: dto.planId,
      fiscal: dto.fiscal,
      fiscalPrice: dto.fiscalPrice,
      customPrice: dto.customPrice,
      customModules: dto.customModules ?? undefined,
      validUntil: endOfDay(dto.validUntil),
      graceDays: dto.graceDays,
      licenseKey: generateLicenseKey(),
    };
  }

  async assertSystemsAvailable(systemIds: number[], actor: string): Promise<void> {
    const systems = await this.prisma.client.system.findMany({
      where: { id: { in: systemIds } },
      select: { id: true, active: true },
    });

    if (systems.length !== systemIds.length) {
      this.logger.warn(`Sistema não encontrado (actor=${actor})`);
      throw new NotFoundException(SYSTEM_NOT_FOUND);
    }

    if (systems.some((system) => !system.active)) {
      this.logger.warn(`Licença negada: sistema inativo (actor=${actor})`);
      throw new BadRequestException(SYSTEM_INACTIVE);
    }
  }

  async assertPlan(systemId: number, planId: number, actor: string): Promise<void> {
    const plan = await this.prisma.client.systemPlan.findFirst({
      where: { id: planId, systemId, active: true },
      select: { id: true },
    });

    if (!plan) {
      this.logger.warn(`Plano inválido (actor=${actor}, id=${planId})`);
      throw new BadRequestException('Plano não encontrado ou inativo neste sistema');
    }
  }

  async add(customerId: number, dto: CreateLicenseDto, actor: string): Promise<CustomerLicenseResponseDto> {
    try {
      const customer = await this.prisma.client.customer.findUnique({
        where: { id: customerId },
        select: { id: true },
      });

      if (!customer) {
        this.logger.warn(`Cliente não encontrado (actor=${actor}, id=${customerId})`);
        throw new NotFoundException(CUSTOMER_NOT_FOUND);
      }

      await this.assertSystemsAvailable([dto.systemId], actor);
      await this.assertPlan(dto.systemId, dto.planId, actor);

      const existing = await this.prisma.client.license.findUnique({
        where: { customerId_systemId: { customerId, systemId: dto.systemId } },
        select: { id: true },
      });

      if (existing) {
        this.logger.warn(`Licença já existe (actor=${actor}, existente=${existing.id})`);
        throw new ConflictException(LICENSE_ALREADY_EXISTS);
      }

      const license = await this.prisma.client.license.create({
        data: { customerId, ...this.buildData(dto) },
        include,
      });

      this.logger.log(`Licença criada (actor=${actor}, id=${license.id})`);
      return new CustomerLicenseResponseDto(license);
    } catch (error) {
      rethrow(this.logger, error, `Falha ao criar licença (actor=${actor}, cliente=${customerId})`);
    }
  }

  async update(id: number, dto: UpdateLicenseDto, actor: string): Promise<CustomerLicenseResponseDto> {
    try {
      const current = await this.findOrFail(id);
      const data: Prisma.LicenseUncheckedUpdateInput = {};

      if (dto.planId !== undefined && dto.planId !== current.planId) {
        await this.assertPlan(current.systemId, dto.planId, actor);
        data.planId = dto.planId;
      }
      if (dto.fiscal !== undefined && dto.fiscal !== current.fiscal) data.fiscal = dto.fiscal;
      if (dto.fiscalPrice !== undefined && dto.fiscalPrice !== Number(current.fiscalPrice)) {
        data.fiscalPrice = dto.fiscalPrice;
      }
      const price = current.customPrice === null ? null : Number(current.customPrice);
      if (dto.customPrice !== undefined && dto.customPrice !== price) data.customPrice = dto.customPrice;
      if (
        dto.customModules !== undefined &&
        JSON.stringify(dto.customModules) !== JSON.stringify(current.customModules)
      ) {
        data.customModules = dto.customModules ?? Prisma.DbNull;
      }
      if (dto.graceDays !== undefined && dto.graceDays !== current.graceDays) data.graceDays = dto.graceDays;
      if (dto.validUntil !== undefined && dto.validUntil !== toDateOnly(current.validUntil)) {
        data.validUntil = endOfDay(dto.validUntil);
      }

      const changed = Object.keys(data);

      if (changed.length === 0) {
        this.logger.warn(`Edição de licença sem alterações (actor=${actor}, id=${id})`);
        return new CustomerLicenseResponseDto(current);
      }

      const license = await this.prisma.client.license.update({ where: { id }, data, include });

      this.logger.log(`Licença editada (actor=${actor}, id=${id}, campos=${changed.join(',')})`);
      return new CustomerLicenseResponseDto(license);
    } catch (error) {
      rethrow(this.logger, error, `Falha ao editar licença (actor=${actor}, id=${id})`);
    }
  }

  /** Renova para o mesmo dia do mês seguinte, sempre a partir do vencimento atual. */
  async renew(id: number, actor: string): Promise<CustomerLicenseResponseDto> {
    try {
      const current = await this.findOrFail(id);
      const next = addMonthsSameDay(toDateOnly(current.validUntil), 1);

      const license = await this.prisma.client.license.update({
        where: { id },
        data: { validUntil: endOfDay(next) },
        include,
      });

      this.logger.log(`Licença renovada (actor=${actor}, id=${id}, campos=validUntil)`);
      return new CustomerLicenseResponseDto(license);
    } catch (error) {
      rethrow(this.logger, error, `Falha ao renovar licença (actor=${actor}, id=${id})`);
    }
  }

  async setActive(id: number, active: boolean, actor: string): Promise<CustomerLicenseResponseDto> {
    try {
      const current = await this.findOrFail(id);

      if (current.active === active) {
        this.logger.warn(`Licença já está ${active ? 'ativa' : 'inativa'} (actor=${actor}, id=${id})`);
        return new CustomerLicenseResponseDto(current);
      }

      const license = await this.prisma.client.license.update({ where: { id }, data: { active }, include });

      this.logger.log(`Licença ${active ? 'reativada' : 'inativada'} (actor=${actor}, id=${id})`);
      return new CustomerLicenseResponseDto(license);
    } catch (error) {
      rethrow(this.logger, error, `Falha ao alterar situação da licença (actor=${actor}, id=${id})`);
    }
  }

  async getUsage(id: number): Promise<CustomerUsageResponseDto | null> {
    await this.findOrFail(id);

    const report = await this.prisma.client.usageReport.findUnique({ where: { licenseId: id } });

    return report ? new CustomerUsageResponseDto(report) : null;
  }

  private async findOrFail(id: number) {
    const license = await this.prisma.client.license.findUnique({ where: { id }, include });

    if (!license) {
      this.logger.warn(`Licença não encontrada (id=${id})`);
      throw new NotFoundException(LICENSE_NOT_FOUND);
    }

    return license;
  }

  async remove(id: number, actor: string): Promise<void> {
    try {
      const license = await this.findOrFail(id);

      if (license.active) {
        this.logger.warn(`Exclusão negada: licença ativa (actor=${actor}, id=${id})`);
        throw new ConflictException(LICENSE_STILL_ACTIVE);
      }

      const total = await this.prisma.client.license.count({ where: { customerId: license.customerId } });

      if (total <= 1) {
        this.logger.warn(`Exclusão negada: única licença do cliente (actor=${actor}, id=${id})`);
        throw new ConflictException(LAST_LICENSE);
      }

      await this.prisma.client.$transaction(async (tx) => {
        await tx.usageReport.deleteMany({ where: { licenseId: id } });
        await tx.license.delete({ where: { id } });
      });

      this.logger.log(`Licença excluída (actor=${actor}, id=${id})`);
    } catch (error) {
      rethrow(this.logger, error, `Falha ao excluir licença (actor=${actor}, id=${id})`);
    }
  }
}
