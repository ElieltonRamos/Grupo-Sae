import { ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/database/prisma.service.js';
import { PaginatedResponseDto } from '../../common/dto/paginated-response.dto.js';
import { addMonthsSameDay, endOfDay, toDateOnly } from '../../common/utils/date-utils.js';
import { generateLicenseKey } from '../../common/utils/license-key.js';
import { rethrow } from '../../common/utils/logging.js';
import { CreateCustomerDto } from './dto/create-customer.dto.js';
import { CustomerResponseDto } from './dto/customer-response.dto.js';
import { CustomersSummaryResponseDto } from './dto/customers-summary-response.dto.js';
import { ListCustomersQueryDto } from './dto/list-customers-query.dto.js';
import { UpdateCustomerDto } from './dto/update-customer.dto.js';
import { getLicenseStatus } from './license-status.js';
import { Customer, Prisma } from '../../../generated/prisma/client.js';
import { CustomerUsageResponseDto } from './dto/customer-usage-response.dto.js';

const CUSTOMER_NOT_FOUND = 'Cliente não encontrado';
const CNPJ_ALREADY_EXISTS = 'Já existe um cliente com este CNPJ';

@Injectable()
export class CustomersService {
  private readonly logger = new Logger(CustomersService.name);

  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: ListCustomersQueryDto): Promise<PaginatedResponseDto<CustomerResponseDto>> {
    const now = new Date();
    const where: Prisma.CustomerWhereInput = {};

    if (query.plan) where.plan = query.plan;
    if (query.isTest !== undefined) where.isTest = query.isTest;

    if (query.search) {
      const digits = query.search.replace(/\D/g, '');
      where.OR = [{ name: { contains: query.search } }, ...(digits ? [{ cnpj: { contains: digits } }] : [])];
    }

    // A situação depende de active, validUntil e graceDays por linha; com o volume
    // de clientes, filtrar, ordenar e paginar em memória é mais simples que SQL.
    const rows = await this.prisma.client.customer.findMany({ where });

    const filtered = rows.filter((customer) => {
      const { status, daysRemaining } = getLicenseStatus(customer, now);

      if (query.status && status !== query.status) return false;

      if (query.expiresInDays !== undefined) {
        return (
          (status === 'active' || status === 'expiring') &&
          daysRemaining !== null &&
          daysRemaining <= query.expiresInDays
        );
      }

      return true;
    });

    const direction = query.order === 'desc' ? -1 : 1;
    const byName = (a: Customer, b: Customer) => a.name.localeCompare(b.name, 'pt-BR');

    filtered.sort((a, b) => {
      let result: number;

      switch (query.sortBy) {
        case 'validUntil':
          result = a.validUntil.getTime() - b.validUntil.getTime();
          break;
        case 'createdAt':
          result = a.createdAt.getTime() - b.createdAt.getTime();
          break;
        case 'plan':
          result = a.plan.localeCompare(b.plan) || byName(a, b);
          break;
        default:
          result = byName(a, b);
      }

      return (result || a.id - b.id) * direction;
    });

    const start = (query.page - 1) * query.limit;
    const data = filtered.slice(start, start + query.limit).map((customer) => new CustomerResponseDto(customer, now));

    return new PaginatedResponseDto(data, filtered.length, query.page, query.limit);
  }

  async summary(): Promise<CustomersSummaryResponseDto> {
    const now = new Date();
    const rows = await this.prisma.client.customer.findMany({
      select: { active: true, validUntil: true, graceDays: true },
    });
    const counts = { total: rows.length, active: 0, expiring: 0, expired: 0, inactive: 0 };

    for (const row of rows) {
      switch (getLicenseStatus(row, now).status) {
        case 'inactive':
          counts.inactive++;
          break;
        case 'expiring':
          counts.expiring++;
          counts.active++;
          break;
        case 'active':
          counts.active++;
          break;
        default:
          counts.expired++;
      }
    }

    return new CustomersSummaryResponseDto(counts);
  }

  async findOne(id: number): Promise<CustomerResponseDto> {
    return new CustomerResponseDto(await this.findOrFail(id));
  }

  async getUsage(id: number): Promise<CustomerUsageResponseDto | null> {
    await this.findOrFail(id);

    const report = await this.prisma.client.usageReport.findUnique({ where: { customerId: id } });

    return report ? new CustomerUsageResponseDto(report) : null;
  }

  async create(dto: CreateCustomerDto, actor: string): Promise<CustomerResponseDto> {
    try {
      await this.assertCnpjAvailable(dto.cnpj, actor);

      const customer = await this.prisma.client.customer.create({
        data: {
          name: dto.name,
          cnpj: dto.cnpj,
          plan: dto.plan,
          licenseKey: generateLicenseKey(),
          validUntil: endOfDay(dto.validUntil),
          graceDays: dto.graceDays,
          isTest: dto.isTest,
          contactName: dto.contactName,
          phone: dto.phone,
          email: dto.email,
          notes: dto.notes,
        },
      });

      this.logger.log(`Cliente criado (actor=${actor}, id=${customer.id})`);
      return new CustomerResponseDto(customer);
    } catch (error) {
      rethrow(this.logger, error, `Falha ao criar cliente (actor=${actor})`);
    }
  }

  async update(id: number, dto: UpdateCustomerDto, actor: string): Promise<CustomerResponseDto> {
    try {
      const current = await this.findOrFail(id);

      const candidates: Record<string, unknown> = {
        name: dto.name,
        cnpj: dto.cnpj,
        plan: dto.plan,
        graceDays: dto.graceDays,
        isTest: dto.isTest,
        contactName: dto.contactName,
        phone: dto.phone,
        email: dto.email,
        notes: dto.notes,
      };

      const data: Record<string, unknown> = {};

      for (const [field, value] of Object.entries(candidates)) {
        if (value !== undefined && value !== current[field as keyof Customer]) {
          data[field] = value;
        }
      }

      if (dto.validUntil !== undefined && dto.validUntil !== toDateOnly(current.validUntil)) {
        data.validUntil = endOfDay(dto.validUntil);
      }

      const changed = Object.keys(data);

      if (changed.length === 0) {
        this.logger.warn(`Edição de cliente sem alterações (actor=${actor}, id=${id})`);
        return new CustomerResponseDto(current);
      }

      if (data.cnpj) {
        await this.assertCnpjAvailable(data.cnpj as string, actor, id);
      }

      const customer = await this.prisma.client.customer.update({
        where: { id },
        data: data as Prisma.CustomerUpdateInput,
      });

      this.logger.log(`Cliente editado (actor=${actor}, id=${id}, campos=${changed.join(',')})`);
      return new CustomerResponseDto(customer);
    } catch (error) {
      rethrow(this.logger, error, `Falha ao editar cliente (actor=${actor}, id=${id})`);
    }
  }

  /** Renova para o mesmo dia do mês seguinte, sempre a partir do vencimento atual. */
  async renew(id: number, actor: string): Promise<CustomerResponseDto> {
    try {
      const current = await this.findOrFail(id);
      const next = addMonthsSameDay(toDateOnly(current.validUntil), 1);

      const customer = await this.prisma.client.customer.update({
        where: { id },
        data: { validUntil: endOfDay(next) },
      });

      this.logger.log(`Licença renovada (actor=${actor}, id=${id}, campos=validUntil)`);
      return new CustomerResponseDto(customer);
    } catch (error) {
      rethrow(this.logger, error, `Falha ao renovar licença (actor=${actor}, id=${id})`);
    }
  }

  async setActive(id: number, active: boolean, actor: string): Promise<CustomerResponseDto> {
    try {
      const current = await this.findOrFail(id);

      if (current.active === active) {
        this.logger.warn(`Cliente já está ${active ? 'ativo' : 'inativo'} (actor=${actor}, id=${id})`);
        return new CustomerResponseDto(current);
      }

      const customer = await this.prisma.client.customer.update({ where: { id }, data: { active } });

      this.logger.log(`Cliente ${active ? 'reativado' : 'inativado'} (actor=${actor}, id=${id})`);
      return new CustomerResponseDto(customer);
    } catch (error) {
      rethrow(this.logger, error, `Falha ao alterar situação do cliente (actor=${actor}, id=${id})`);
    }
  }

  private async findOrFail(id: number): Promise<Customer> {
    const customer = await this.prisma.client.customer.findUnique({ where: { id } });

    if (!customer) {
      this.logger.warn(`Cliente não encontrado (id=${id})`);
      throw new NotFoundException(CUSTOMER_NOT_FOUND);
    }

    return customer;
  }

  private async assertCnpjAvailable(cnpj: string, actor: string, ignoreId?: number): Promise<void> {
    const existing = await this.prisma.client.customer.findUnique({ where: { cnpj }, select: { id: true } });

    if (existing && existing.id !== ignoreId) {
      this.logger.warn(`CNPJ já cadastrado (actor=${actor}, existente=${existing.id})`);
      throw new ConflictException(CNPJ_ALREADY_EXISTS);
    }
  }
}
