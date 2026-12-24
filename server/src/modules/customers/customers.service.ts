import { ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/database/prisma.service.js';
import { PaginatedResponseDto } from '../../common/dto/paginated-response.dto.js';
import { rethrow } from '../../common/utils/logging.js';
import { CreateCustomerDto } from './dto/create-customer.dto.js';
import { CreateLicenseDto } from './dto/create-license.dto.js';
import { CustomerLicenseResponseDto } from './dto/customer-license-response.dto.js';
import { CustomerResponseDto } from './dto/customer-response.dto.js';
import { CustomersSummaryResponseDto } from './dto/customers-summary-response.dto.js';
import { ListCustomersQueryDto } from './dto/list-customers-query.dto.js';
import { UpdateCustomerDto } from './dto/update-customer.dto.js';
import { getLicenseStatus } from './license-status.js';
import { LicensesService } from './licenses.service.js';
import { Prisma, Customer, License, System } from '../../../generated/prisma/client.js';

const CUSTOMER_NOT_FOUND = 'Cliente não encontrado';
const CNPJ_ALREADY_EXISTS = 'Já existe um cliente com este CNPJ';

const include = {
  licenses: {
    include: { system: true, plan: { include: { businessType: true } } },
    orderBy: { system: { name: 'asc' } },
  },
} satisfies Prisma.CustomerInclude;

type CustomerWithLicenses = Prisma.CustomerGetPayload<{ include: typeof include }>;

@Injectable()
export class CustomersService {
  private readonly logger = new Logger(CustomersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly licensesService: LicensesService,
  ) {}

  async findAll(query: ListCustomersQueryDto): Promise<PaginatedResponseDto<CustomerResponseDto>> {
    const now = new Date();
    const where: Prisma.CustomerWhereInput = {};

    if (query.search) {
      const digits = query.search.replace(/\D/g, '');
      where.OR = [{ name: { contains: query.search } }, ...(digits ? [{ cnpj: { contains: digits } }] : [])];
    }

    const rows = await this.prisma.client.customer.findMany({ where, include });

    const hasLicenseFilter =
      query.systemId !== undefined ||
      query.planId !== undefined ||
      query.status !== undefined ||
      query.expiresInDays !== undefined;

    // Os filtros precisam ser atendidos pela mesma licença.
    const matches = (license: CustomerWithLicenses['licenses'][number]) => {
      if (query.systemId !== undefined && license.systemId !== query.systemId) return false;
      if (query.planId !== undefined && license.planId !== query.planId) return false;

      const { status, daysRemaining } = getLicenseStatus(license, now);

      if (query.status && status !== query.status) return false;

      if (query.expiresInDays !== undefined) {
        return (
          (status === 'active' || status === 'expiring') &&
          daysRemaining !== null &&
          daysRemaining <= query.expiresInDays
        );
      }

      return true;
    };

    const filtered = hasLicenseFilter ? rows.filter((customer) => customer.licenses.some(matches)) : rows;

    // Vencimento mais próximo entre as licenças ativas (só a do sistema filtrado, se houver).
    const nextExpiry = (customer: CustomerWithLicenses) =>
      Math.min(
        Number.MAX_SAFE_INTEGER,
        ...customer.licenses
          .filter((l) => l.active && (query.systemId === undefined || l.systemId === query.systemId))
          .map((l) => l.validUntil.getTime()),
      );

    const direction = query.order === 'desc' ? -1 : 1;

    filtered.sort((a, b) => {
      let result: number;

      switch (query.sortBy) {
        case 'validUntil':
          result = nextExpiry(a) - nextExpiry(b);
          break;
        case 'createdAt':
          result = a.createdAt.getTime() - b.createdAt.getTime();
          break;
        default:
          result = a.name.localeCompare(b.name, 'pt-BR');
      }

      return (result || a.id - b.id) * direction;
    });

    const start = (query.page - 1) * query.limit;
    const data = filtered.slice(start, start + query.limit).map((customer) => new CustomerResponseDto(customer, now));

    return new PaginatedResponseDto(data, filtered.length, query.page, query.limit);
  }

  async summary(): Promise<CustomersSummaryResponseDto> {
    const now = new Date();
    const rows = await this.prisma.client.license.findMany({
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

  async create(dto: CreateCustomerDto, actor: string): Promise<CustomerResponseDto> {
    try {
      await this.assertCnpjAvailable(dto.cnpj, actor);

      await this.licensesService.assertSystemsAvailable(
        dto.licenses.map((license) => license.systemId),
        actor,
      );
      for (const license of dto.licenses) {
        await this.licensesService.assertPlan(license.systemId, license.planId, actor);
      }

      const customer = await this.prisma.client.customer.create({
        data: {
          name: dto.name,
          cnpj: dto.cnpj,
          contactName: dto.contactName,
          phone: dto.phone,
          email: dto.email,
          notes: dto.notes,
          licenses: { create: dto.licenses.map((license) => this.licensesService.buildData(license)) },
        },
        include,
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
        contactName: dto.contactName,
        phone: dto.phone,
        email: dto.email,
        notes: dto.notes,
      };

      const data: Record<string, unknown> = {};

      for (const [field, value] of Object.entries(candidates)) {
        if (value !== undefined && value !== current[field as keyof CustomerWithLicenses]) {
          data[field] = value;
        }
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
        include,
      });

      this.logger.log(`Cliente editado (actor=${actor}, id=${id}, campos=${changed.join(',')})`);
      return new CustomerResponseDto(customer);
    } catch (error) {
      rethrow(this.logger, error, `Falha ao editar cliente (actor=${actor}, id=${id})`);
    }
  }

  private async findOrFail(id: number): Promise<CustomerWithLicenses> {
    const customer = await this.prisma.client.customer.findUnique({ where: { id }, include });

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
