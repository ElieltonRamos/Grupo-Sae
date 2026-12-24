import { ApiPropertyOptional } from '@nestjs/swagger';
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
  ValidateIf,
} from 'class-validator';
import { IsDateOnly, notUndefined, ValidationMessages } from '../../../common/utils/validation.js';
import { FISCAL_MODULE, MODULE_KEY } from '../../systems/dto/system-module.dto.js';

export class UpdateLicenseDto {
  @ApiPropertyOptional({ example: 1 })
  @ValidateIf(notUndefined)
  @IsInt({ message: ValidationMessages.IS_INT('O plano') })
  @Min(1, { message: ValidationMessages.MIN('O plano', 1) })
  planId?: number;

  @ApiPropertyOptional({ default: false })
  @ValidateIf(notUndefined)
  @IsBoolean({ message: ValidationMessages.IS_BOOLEAN('O campo emissão fiscal') })
  fiscal?: boolean;

  @ApiPropertyOptional({ default: 80 })
  @ValidateIf(notUndefined)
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

  @ApiPropertyOptional({ description: 'Último dia de validade (AAAA-MM-DD)', example: '2027-01-31' })
  @ValidateIf(notUndefined)
  @IsDateOnly({ message: ValidationMessages.IS_DATE_ONLY('A validade') })
  validUntil?: string;

  @ApiPropertyOptional({ description: 'Dias de tolerância', example: 5, minimum: 0, maximum: 365 })
  @ValidateIf(notUndefined)
  @IsInt({ message: ValidationMessages.IS_INT('A tolerância') })
  @Min(0, { message: ValidationMessages.MIN('A tolerância', 0) })
  @Max(365, { message: ValidationMessages.MAX('A tolerância', 365) })
  graceDays?: number;
}
