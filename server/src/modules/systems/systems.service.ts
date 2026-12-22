import { ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/database/prisma.service.js';
import { PaginatedResponseDto } from '../../common/dto/paginated-response.dto.js';
import { rethrow } from '../../common/utils/logging.js';
import { Prisma, System } from '../../../generated/prisma/client.js';
import { CreateSystemDto } from './dto/create-system.dto.js';
import { ListSystemsQueryDto } from './dto/list-systems-query.dto.js';
import { SystemResponseDto } from './dto/system-response.dto.js';
import { UpdateSystemDto } from './dto/update-system.dto.js';

const SYSTEM_NOT_FOUND = 'Sistema não encontrado';
const CODE_ALREADY_EXISTS = 'Já existe um sistema com este código';

@Injectable()
export class SystemsService {
  private readonly logger = new Logger(SystemsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: ListSystemsQueryDto): Promise<PaginatedResponseDto<SystemResponseDto>> {
    const where: Prisma.SystemWhereInput = {};

    if (query.active !== undefined) where.active = query.active;

    if (query.search) {
      where.OR = [{ code: { contains: query.search } }, { name: { contains: query.search } }];
    }

    const [rows, total] = await Promise.all([
      this.prisma.client.system.findMany({
        where,
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.client.system.count({ where }),
    ]);

    return new PaginatedResponseDto(
      rows.map((system) => new SystemResponseDto(system)),
      total,
      query.page,
      query.limit,
    );
  }

  async create(dto: CreateSystemDto, actor: string): Promise<SystemResponseDto> {
    try {
      const existing = await this.prisma.client.system.findUnique({ where: { code: dto.code }, select: { id: true } });

      if (existing) {
        this.logger.warn(`Código de sistema já cadastrado (actor=${actor}, existente=${existing.id})`);
        throw new ConflictException(CODE_ALREADY_EXISTS);
      }

      const system = await this.prisma.client.system.create({ data: { code: dto.code, name: dto.name } });

      this.logger.log(`Sistema criado (actor=${actor}, id=${system.id})`);
      return new SystemResponseDto(system);
    } catch (error) {
      rethrow(this.logger, error, `Falha ao criar sistema (actor=${actor})`);
    }
  }

  async update(id: number, dto: UpdateSystemDto, actor: string): Promise<SystemResponseDto> {
    try {
      const current = await this.findOrFail(id);
      const data: Prisma.SystemUpdateInput = {};

      if (dto.name !== undefined && dto.name !== current.name) data.name = dto.name;
      if (dto.active !== undefined && dto.active !== current.active) data.active = dto.active;

      const changed = Object.keys(data);

      if (changed.length === 0) {
        this.logger.warn(`Edição de sistema sem alterações (actor=${actor}, id=${id})`);
        return new SystemResponseDto(current);
      }

      const system = await this.prisma.client.system.update({ where: { id }, data });

      this.logger.log(`Sistema editado (actor=${actor}, id=${id}, campos=${changed.join(',')})`);
      return new SystemResponseDto(system);
    } catch (error) {
      rethrow(this.logger, error, `Falha ao editar sistema (actor=${actor}, id=${id})`);
    }
  }

  private async findOrFail(id: number): Promise<System> {
    const system = await this.prisma.client.system.findUnique({ where: { id } });

    if (!system) {
      this.logger.warn(`Sistema não encontrado (id=${id})`);
      throw new NotFoundException(SYSTEM_NOT_FOUND);
    }

    return system;
  }
}