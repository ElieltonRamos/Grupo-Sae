import { BadRequestException, ForbiddenException, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { createHash, timingSafeEqual } from 'crypto';
import { PrismaService } from '../../common/database/prisma.service.js';
import { rethrow } from '../../common/utils/logging.js';
import { getBlockAt } from '../customers/license-status.js';
import { getModules } from '../customers/license-pricing.js';
import { LicenseRequestDto } from './dto/license-request.dto.js';
import { LicenseResponseDto } from './dto/license-response.dto.js';
import { UsageReportDto } from './dto/usage-report.dto.js';
import { Prisma } from '../../../generated/prisma/client.js';

export const LICENSE_ISSUER = 'grupo-sae-licensing';

const INVALID_CREDENTIALS = 'CNPJ ou chave de licença inválidos';
const LICENSE_INACTIVE = 'Licença inativa';
const INVALID_USAGE = 'Resumo de uso inválido';
const MAX_USAGE_TABLES = 500;
const MAX_TABLE_NAME_LENGTH = 100;

const UNKNOWN_ACTOR = 'desconhecido';

const digest = (value: string) => createHash('sha256').update(value).digest();
const safeEqual = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));

@Injectable()
export class LicensingService {
  private readonly logger = new Logger(LicensingService.name);
  private readonly privateKey: string;
  private readonly keyId: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    config: ConfigService,
  ) {
    this.privateKey = config.getOrThrow<string>('LICENSE_PRIVATE_KEY');
    this.keyId = config.getOrThrow<string>('LICENSE_KEY_ID');
  }

  /** Emite o token para licença ativa, mesmo vencida: quem decide pelos claims é o ERP. */
  async issueToken(dto: LicenseRequestDto): Promise<LicenseResponseDto> {
    try {
      const { customer, license } = await this.authenticate(dto);
      const actor = `cliente:${customer.id}`;

      if (!license.active) {
        this.logger.warn(`Licença negada: inativa (actor=${actor}, id=${license.id})`);
        throw new ForbiddenException(LICENSE_INACTIVE);
      }

      const licenseToken = await this.jwt.signAsync(
        {
          cnpj: customer.cnpj,
          system: license.system.code,
          plan: license.plan.name,
          businessType: license.plan.businessType?.code ?? null,
          modules: getModules(license),
          validUntil: license.validUntil.getTime(),
          blockAt: getBlockAt(license.validUntil, license.graceDays).getTime(),
        },
        { privateKey: this.privateKey, algorithm: 'RS256', keyid: this.keyId, issuer: LICENSE_ISSUER },
      );

      this.logger.log(`Licença emitida (actor=${actor}, id=${license.id})`);
      return new LicenseResponseDto(licenseToken);
    } catch (error) {
      rethrow(this.logger, error, 'Falha ao emitir licença');
    }
  }

  /** Guarda só o último envio por licença. Aceita também licença inativa. */
  async recordUsage(dto: UsageReportDto): Promise<void> {
    try {
      const { customer, license } = await this.authenticate(dto);
      const actor = `cliente:${customer.id}`;

      if (!this.isValidUsage(dto.usage)) {
        this.logger.warn(`Resumo de uso inválido (actor=${actor}, id=${license.id})`);
        throw new BadRequestException(INVALID_USAGE);
      }

      const data = {
        loginAt: new Date(dto.loginAt),
        version: dto.version,
        businessType: dto.businessType,
        usage: dto.usage as Prisma.InputJsonValue,
        receivedAt: new Date(),
      };

      await this.prisma.client.usageReport.upsert({
        where: { licenseId: license.id },
        create: { licenseId: license.id, ...data },
        update: data,
        select: { id: true },
      });

      this.logger.log(
        `Resumo de uso recebido (actor=${actor}, id=${license.id}, tabelas=${Object.keys(dto.usage).length})`,
      );
    } catch (error) {
      rethrow(this.logger, error, 'Falha ao registrar resumo de uso');
    }
  }

  /** CNPJ inexistente e chave errada têm a mesma resposta e o mesmo custo de comparação. */
  async authenticate(dto: LicenseRequestDto) {
    const customer = await this.prisma.client.customer.findUnique({
      where: { cnpj: dto.cnpj },
      include: { licenses: { include: { system: true, plan: { include: { businessType: true } } } } },
    });
    const license = customer?.licenses.find((item) => safeEqual(dto.licenseKey, item.licenseKey));

    if (!customer || !license) {
      this.logger.warn(`Acesso negado: CNPJ ou chave inválidos (actor=${UNKNOWN_ACTOR})`);
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }

    return { customer, license };
  }

  private isValidUsage(usage: unknown): usage is Record<string, number> {
    if (typeof usage !== 'object' || usage === null || Array.isArray(usage)) return false;

    const entries = Object.entries(usage);

    return (
      entries.length <= MAX_USAGE_TABLES &&
      entries.every(
        ([table, rows]) =>
          table.length > 0 &&
          table.length <= MAX_TABLE_NAME_LENGTH &&
          Number.isSafeInteger(rows) &&
          (rows as number) >= 0,
      )
    );
  }
}