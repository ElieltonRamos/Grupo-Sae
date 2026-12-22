import { ApiProperty } from '@nestjs/swagger';

export class CustomersSummaryResponseDto {
  @ApiProperty({ description: 'Total de clientes', example: 42 })
  total: number;

  @ApiProperty({ description: 'Ativos (inclui os que vencem em breve)', example: 30 })
  active: number;

  @ApiProperty({ description: 'Ativos que vencem em até 7 dias', example: 3 })
  expiring: number;

  @ApiProperty({ description: 'Vencidos (em tolerância ou bloqueados)', example: 5 })
  expired: number;

  @ApiProperty({ description: 'Inativos', example: 7 })
  inactive: number;

  constructor(counts: { total: number; active: number; expiring: number; expired: number; inactive: number }) {
    this.total = counts.total;
    this.active = counts.active;
    this.expiring = counts.expiring;
    this.expired = counts.expired;
    this.inactive = counts.inactive;
  }
}
