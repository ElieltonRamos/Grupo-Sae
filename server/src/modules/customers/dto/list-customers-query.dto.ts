import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsEnum, IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto.js';
import { trim, ValidationMessages } from '../../../common/utils/validation.js';
import { LICENSE_STATUSES, type LicenseStatus } from '../license-status.js';
import { Plan } from '../../../../generated/prisma/enums.js';

export const CUSTOMER_SORT_FIELDS = ['name', 'validUntil', 'createdAt', 'plan'] as const;
export type CustomerSortField = (typeof CUSTOMER_SORT_FIELDS)[number];

export class ListCustomersQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Busca por nome ou CNPJ', example: 'academia' })
  @IsOptional()
  @trim()
  @IsString({ message: ValidationMessages.IS_STRING('A busca') })
  @MaxLength(100, { message: ValidationMessages.MAX_LENGTH('A busca', 100) })
  search?: string;

  @ApiPropertyOptional({ description: 'Situação da licença', enum: LICENSE_STATUSES })
  @IsOptional()
  @IsIn(LICENSE_STATUSES, { message: ValidationMessages.IS_ENUM('A situação', LICENSE_STATUSES) })
  status?: LicenseStatus;

  @ApiPropertyOptional({ description: 'Plano', enum: Plan })
  @IsOptional()
  @IsEnum(Plan, { message: ValidationMessages.IS_ENUM('O plano', Object.values(Plan)) })
  plan?: Plan;

  @ApiPropertyOptional({ description: 'Somente clientes de teste (true) ou sem teste (false)', example: false })
  @IsOptional()
  @Transform(({ value }: { value: unknown }): unknown => (value === 'true' ? true : value === 'false' ? false : value))
  @IsBoolean({ message: ValidationMessages.IS_BOOLEAN('O filtro de teste') })
  isTest?: boolean;

  @ApiPropertyOptional({
    description: 'Licenças ainda válidas que vencem em até N dias',
    example: 7,
    minimum: 1,
    maximum: 365,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: ValidationMessages.IS_INT('O prazo de vencimento') })
  @Min(1, { message: ValidationMessages.MIN('O prazo de vencimento', 1) })
  @Max(365, { message: ValidationMessages.MAX('O prazo de vencimento', 365) })
  expiresInDays?: number;

  @ApiPropertyOptional({ description: 'Campo de ordenação', enum: CUSTOMER_SORT_FIELDS, default: 'name' })
  @IsOptional()
  @IsIn(CUSTOMER_SORT_FIELDS, { message: ValidationMessages.IS_ENUM('A ordenação', CUSTOMER_SORT_FIELDS) })
  sortBy: CustomerSortField = 'name';

  @ApiPropertyOptional({ description: 'Direção da ordenação', enum: ['asc', 'desc'], default: 'asc' })
  @IsOptional()
  @IsIn(['asc', 'desc'], { message: ValidationMessages.IS_ENUM('A direção', ['asc', 'desc']) })
  order: 'asc' | 'desc' = 'asc';
}
