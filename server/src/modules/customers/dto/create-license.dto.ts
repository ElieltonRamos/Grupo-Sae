import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayNotContains,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsInt,
  IsNumber,
  IsOptional,
  Max,
  Matches,
  Min,
} from 'class-validator';
import { IsDateOnly, ValidationMessages } from '../../../common/utils/validation.js';
import { FISCAL_MODULE, MODULE_KEY } from '../../systems/dto/system-module.dto.js';

export class CreateLicenseDto {
  @ApiProperty({ description: 'Id do sistema', example: 1, minimum: 1 })
  @IsInt({ message: ValidationMessages.IS_INT('O sistema') })
  @Min(1, { message: ValidationMessages.MIN('O sistema', 1) })
  systemId: number;

  @ApiProperty({ example: 1 })
  @IsInt({ message: ValidationMessages.IS_INT('O plano') })
  @Min(1, { message: ValidationMessages.MIN('O plano', 1) })
  planId: number;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean({ message: ValidationMessages.IS_BOOLEAN('O campo emissão fiscal') })
  fiscal?: boolean;

  @ApiPropertyOptional({ default: 80 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 }, { message: ValidationMessages.MONEY('O valor fiscal') })
  @Min(0, { message: ValidationMessages.MIN('O valor fiscal', 0) })
  @Max(999999, { message: ValidationMessages.MAX('O valor fiscal', 999999) })
  fiscalPrice?: number;

  @ApiPropertyOptional({ type: Number, nullable: true })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 }, { message: ValidationMessages.MONEY('O valor negociado') })
  @Min(0, { message: ValidationMessages.MIN('O valor negociado', 0) })
  @Max(999999, { message: ValidationMessages.MAX('O valor negociado', 999999) })
  customPrice?: number | null;

  @ApiPropertyOptional({ type: [String], nullable: true })
  @IsOptional()
  @IsArray({ message: ValidationMessages.MODULE_LIST() })
  @ArrayUnique({ message: ValidationMessages.MODULE_LIST() })
  @ArrayNotContains([FISCAL_MODULE], { message: ValidationMessages.FISCAL_IN_PLAN() })
  @Matches(MODULE_KEY, { each: true, message: ValidationMessages.MODULE_LIST() })
  customModules?: string[] | null;

  @ApiProperty({ description: 'Último dia de validade (AAAA-MM-DD)', example: '2027-01-31' })
  @IsDateOnly({ message: ValidationMessages.IS_DATE_ONLY('A validade') })
  validUntil: string;

  @ApiPropertyOptional({ description: 'Dias de tolerância', example: 5, default: 5, minimum: 0, maximum: 365 })
  @IsOptional()
  @IsInt({ message: ValidationMessages.IS_INT('A tolerância') })
  @Min(0, { message: ValidationMessages.MIN('A tolerância', 0) })
  @Max(365, { message: ValidationMessages.MAX('A tolerância', 365) })
  graceDays?: number;
}
