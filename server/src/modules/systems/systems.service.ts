import { ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/database/prisma.service.js';
import { PaginatedResponseDto } from '../../common/dto/paginated-response.dto.js';
import { rethrow } from '../../common/utils/logging.js';
import { Prisma, System, SystemImage } from '../../../generated/prisma/client.js';
import { CreateSystemDto } from './dto/create-system.dto.js';
import { ListSystemsQueryDto } from './dto/list-systems-query.dto.js';
import { PublicProductDto } from './dto/public-product.dto.js';
import { SystemResponseDto } from './dto/system-response.dto.js';
import { UpdateSystemDto } from './dto/update-system.dto.js';
import { SystemImagesService } from './system-images.service.js';
import { SystemInstallersService } from './system-installers.service.js';

const SYSTEM_NOT_FOUND = 'Sistema não encontrado';
const CODE_ALREADY_EXISTS = 'Já existe um sistema com este código';
const SYSTEM_HAS_LICENSES = 'Sistema com licenças não pode ser excluído. Inative-o';

const include = { images: { orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }] } } satisfies Prisma.SystemInclude;

const publicInclude = {
  ...include,
  plans: {
    where: { active: true },
    orderBy: { price: 'asc' },
    take: 1,
    select: { price: true },
  },
} satisfies Prisma.SystemInclude;

@Injectable()
export class SystemsService {
  private readonly logger = new Logger(SystemsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly images: SystemImagesService,
    private readonly installers: SystemInstallersService,
  ) {}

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
        include,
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

      const system = await this.prisma.client.system.create({ data: { code: dto.code, name: dto.name }, include });

      this.logger.log(`Sistema criado (actor=${actor}, id=${system.id})`);
      return new SystemResponseDto(system);
    } catch (error) {
      rethrow(this.logger, error, `Falha ao criar sistema (actor=${actor})`);
    }
  }

  async findOne(id: number): Promise<SystemResponseDto> {
    return new SystemResponseDto(await this.findOrFail(id));
  }

  async update(id: number, dto: UpdateSystemDto, actor: string): Promise<SystemResponseDto> {
    try {
      const current = await this.findOrFail(id);
      const data: Prisma.SystemUpdateInput = {};

      if (dto.name !== undefined && dto.name !== current.name) data.name = dto.name;
      if (dto.active !== undefined && dto.active !== current.active) data.active = dto.active;

      const fields = ['tagline', 'summary', 'description', 'ctaUrl', 'published', 'sortOrder'] as const;

      for (const field of fields) {
        if (dto[field] !== undefined && dto[field] !== current[field]) {
          Object.assign(data, { [field]: dto[field] });
        }
      }

      if (dto.features !== undefined) {
        const plain = (list: { title: string; description: string }[]) =>
          list.map(({ title, description }) => ({ title, description }));
        const next = plain(dto.features);
        const previous = plain((current.features ?? []) as { title: string; description: string }[]);

        if (JSON.stringify(next) !== JSON.stringify(previous)) data.features = next;
      }

      if (dto.installSteps !== undefined) {
        const plain = (list: { title: string; description: string }[]) =>
          list.map(({ title, description }) => ({ title, description }));
        const next = plain(dto.installSteps);
        const previous = plain((current.installSteps ?? []) as { title: string; description: string }[]);

        if (JSON.stringify(next) !== JSON.stringify(previous)) data.installSteps = next;
      }

      if (dto.moduleCatalog !== undefined) {
        const next = dto.moduleCatalog.map(({ key, label }) => ({ key, label }));
        const previous = ((current.moduleCatalog ?? []) as { key: string; label: string }[])
          .map(({ key, label }) => ({ key, label }));
        if (JSON.stringify(next) !== JSON.stringify(previous)) data.moduleCatalog = next;
      }

      const changed = Object.keys(data);

      if (changed.length === 0) {
        this.logger.warn(`Edição de sistema sem alterações (actor=${actor}, id=${id})`);
        return new SystemResponseDto(current);
      }

      const system = await this.prisma.client.system.update({ where: { id }, data, include });

      this.logger.log(`Sistema editado (actor=${actor}, id=${id}, campos=${changed.join(',')})`);
      return new SystemResponseDto(system);
    } catch (error) {
      rethrow(this.logger, error, `Falha ao editar sistema (actor=${actor}, id=${id})`);
    }
  }

  async remove(id: number, actor: string): Promise<void> {
    try {
      const system = await this.findOrFail(id);
      const licenses = await this.prisma.client.license.count({ where: { systemId: id } });

      if (licenses > 0) {
        this.logger.warn(`Exclusão negada: sistema com licenças (actor=${actor}, id=${id})`);
        throw new ConflictException(SYSTEM_HAS_LICENSES);
      }

      await this.prisma.client.system.delete({ where: { id } });
      await this.images.removeFiles([
        ...system.images.map((image) => image.fileName),
        ...(system.logoFile ? [system.logoFile] : []),
      ]);
      await this.installers.removeDirectory(id);

      this.logger.log(`Sistema excluído (actor=${actor}, id=${id})`);
    } catch (error) {
      rethrow(this.logger, error, `Falha ao excluir sistema (actor=${actor}, id=${id})`);
    }
  }

  async findPublished(): Promise<PublicProductDto[]> {
    const rows = await this.prisma.client.system.findMany({
      where: { published: true, active: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: publicInclude,
    });

    return rows.map((system) => new PublicProductDto(system));
  }

  async findPublishedByCode(code: string): Promise<PublicProductDto> {
    const system = await this.prisma.client.system.findFirst({
      where: { code, published: true, active: true },
      include: publicInclude,
    });

    if (!system) throw new NotFoundException('Produto não encontrado');

    return new PublicProductDto(system);
  }

  async findOrFail(id: number): Promise<System & { images: SystemImage[] }> {
    const system = await this.prisma.client.system.findUnique({ where: { id }, include });

    if (!system) {
      this.logger.warn(`Sistema não encontrado (id=${id})`);
      throw new NotFoundException(SYSTEM_NOT_FOUND);
    }

    return system;
  }
}