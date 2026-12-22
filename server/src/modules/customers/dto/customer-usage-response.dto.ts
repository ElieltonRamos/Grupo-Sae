import { ApiProperty } from '@nestjs/swagger';
import { getUsageMetric } from '../usage-metric.js';
import { UsageReport } from '../../../../generated/prisma/client.js';

export class UsedTableDto {
  @ApiProperty({ description: 'Nome da tabela', example: 'sales' })
  table: string;

  @ApiProperty({ description: 'Quantidade de registros', example: 1520 })
  rows: number;
}

export class CustomerUsageResponseDto {
  @ApiProperty({ description: 'Último login informado', example: '2026-12-21T13:00:00.000Z' })
  loginAt: Date;

  @ApiProperty({ description: 'Data de recebimento do envio', example: '2026-12-21T13:00:05.000Z' })
  receivedAt: Date;

  @ApiProperty({ description: 'Versão instalada', example: '1.4.2' })
  version: string;

  @ApiProperty({ description: 'Tipo de negócio', example: 'restaurant' })
  businessType: string;

  @ApiProperty({ description: 'Tabelas consideradas', example: 20 })
  total: number;

  @ApiProperty({ description: 'Tabelas com registros', example: 12 })
  used: number;

  @ApiProperty({ description: 'Percentual de utilização', example: 60, minimum: 0, maximum: 100 })
  percentage: number;

  @ApiProperty({ description: 'Tabelas com registros', type: [UsedTableDto] })
  usedTables: UsedTableDto[];

  @ApiProperty({ description: 'Nomes das tabelas sem registros', type: [String], example: ['invoices'] })
  unusedTables: string[];

  constructor(report: UsageReport) {
    const metric = getUsageMetric(report.usage as Record<string, number>);

    this.loginAt = report.loginAt;
    this.receivedAt = report.receivedAt;
    this.version = report.version;
    this.businessType = report.businessType;
    this.total = metric.total;
    this.used = metric.used;
    this.percentage = metric.percentage;
    this.usedTables = metric.usedTables;
    this.unusedTables = metric.unusedTables;
  }
}
