import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto.js';
import { trim, ValidationMessages } from '../../../common/utils/validation.js';

export class ListSystemsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Busca por código ou nome', example: 'erp' })
  @IsOptional()
  @trim()
  @IsString({ message: ValidationMessages.IS_STRING('A busca') })
  @MaxLength(100, { message: ValidationMessages.MAX_LENGTH('A busca', 100) })
  search?: string;

  @ApiPropertyOptional({ description: 'Filtrar por ativos ou inativos', example: true })
  @IsOptional()
  @Transform(({ value }: { value: unknown }): unknown => (value === 'true' ? true : value === 'false' ? false : value))
  @IsBoolean({ message: ValidationMessages.IS_BOOLEAN('O filtro de ativo') })
  active?: boolean;
}