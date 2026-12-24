import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { notUndefined, trim, trimOrNull, ValidationMessages } from '../../../common/utils/validation.js';
import { SystemFeatureDto } from './system-feature.dto.js';
import { SystemInstallStepDto } from './system-install-step.dto.js';
import { SystemModuleDto } from './system-module.dto.js';

export class UpdateSystemDto {
  @ApiPropertyOptional({ description: 'Nome do sistema', example: 'Blue ERP' })
  @ValidateIf(notUndefined)
  @trim()
  @IsString({ message: ValidationMessages.IS_STRING('O nome') })
  @IsNotEmpty({ message: ValidationMessages.REQUIRED('O nome') })
  @MaxLength(191, { message: ValidationMessages.MAX_LENGTH('O nome', 191) })
  name?: string;

  @ApiPropertyOptional({ description: 'Sistema ativo', example: true })
  @ValidateIf(notUndefined)
  @IsBoolean({ message: ValidationMessages.IS_BOOLEAN('O campo ativo') })
  active?: boolean;

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @trimOrNull()
  @IsString({ message: ValidationMessages.IS_STRING('A chamada') })
  @MaxLength(120, { message: ValidationMessages.MAX_LENGTH('A chamada', 120) })
  tagline?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @trimOrNull()
  @IsString({ message: ValidationMessages.IS_STRING('O resumo') })
  @MaxLength(160, { message: ValidationMessages.MAX_LENGTH('O resumo', 160) })
  summary?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @trimOrNull()
  @IsString({ message: ValidationMessages.IS_STRING('A descrição') })
  @MaxLength(5000, { message: ValidationMessages.MAX_LENGTH('A descrição', 5000) })
  description?: string | null;

  @ApiPropertyOptional({ type: [SystemFeatureDto] })
  @ValidateIf(notUndefined)
  @IsArray({ message: ValidationMessages.FEATURE_LIST() })
  @ValidateNested({ each: true, message: ValidationMessages.FEATURE_LIST() })
  @Type(() => SystemFeatureDto)
  features?: SystemFeatureDto[];

  @ApiPropertyOptional({ type: [SystemInstallStepDto] })
  @ValidateIf(notUndefined)
  @IsArray({ message: ValidationMessages.STEP_LIST() })
  @ValidateNested({ each: true, message: ValidationMessages.STEP_LIST() })
  @Type(() => SystemInstallStepDto)
  installSteps?: SystemInstallStepDto[];

  @ApiPropertyOptional({ type: [SystemModuleDto] })
  @ValidateIf(notUndefined)
  @IsArray({ message: ValidationMessages.MODULE_LIST() })
  @ArrayUnique((item: SystemModuleDto) => item?.key, { message: ValidationMessages.MODULE_LIST() })
  @ValidateNested({ each: true, message: ValidationMessages.MODULE_LIST() })
  @Type(() => SystemModuleDto)
  moduleCatalog?: SystemModuleDto[];

  @ApiPropertyOptional({ type: String, nullable: true, example: 'https://wa.me/5538999999999' })
  @IsOptional()
  @trimOrNull()
  @IsUrl({ protocols: ['https'], require_protocol: true }, { message: ValidationMessages.HTTPS_URL('O link') })
  @MaxLength(500, { message: ValidationMessages.MAX_LENGTH('O link', 500) })
  ctaUrl?: string | null;

  @ApiPropertyOptional({ example: true })
  @ValidateIf(notUndefined)
  @IsBoolean({ message: ValidationMessages.IS_BOOLEAN('O campo publicado') })
  published?: boolean;

  @ApiPropertyOptional({ example: 0, minimum: 0 })
  @ValidateIf(notUndefined)
  @IsInt({ message: ValidationMessages.IS_INT('A ordem') })
  @Min(0, { message: ValidationMessages.MIN('A ordem', 0) })
  sortOrder?: number;
}