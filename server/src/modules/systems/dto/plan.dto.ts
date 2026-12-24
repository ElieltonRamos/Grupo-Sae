import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayNotContains, ArrayUnique, IsArray, IsBoolean, IsInt, IsNotEmpty, IsNumber, IsOptional,
  IsString, Matches, Max, MaxLength, Min, ValidateIf,
} from 'class-validator';
import { notUndefined, trim, ValidationMessages } from '../../../common/utils/validation.js';
import { SystemBusinessType, SystemPlan } from '../../../../generated/prisma/client.js';
import { FISCAL_MODULE, MODULE_KEY } from './system-module.dto.js';

export class CreatePlanDto {
  @ApiProperty({ example: 'Delivery' })
  @trim()
  @IsString({ message: ValidationMessages.IS_STRING('O nome') })
  @IsNotEmpty({ message: ValidationMessages.REQUIRED('O nome') })
  @MaxLength(80, { message: ValidationMessages.MAX_LENGTH('O nome', 80) })
  name: string;

  @ApiPropertyOptional({ type: Number, nullable: true, example: 1 })
  @IsOptional()
  @IsInt({ message: ValidationMessages.IS_INT('O tipo de empresa') })
  @Min(1, { message: ValidationMessages.MIN('O tipo de empresa', 1) })
  businessTypeId?: number | null;

  @ApiProperty({ example: 150 })
  @IsNumber({ maxDecimalPlaces: 2 }, { message: ValidationMessages.MONEY('O preço') })
  @Min(0, { message: ValidationMessages.MIN('O preço', 0) })
  @Max(999999, { message: ValidationMessages.MAX('O preço', 999999) })
  price: number;

  @ApiProperty({ type: [String], example: ['/clientes', '/produtos'] })
  @IsArray({ message: ValidationMessages.MODULE_LIST() })
  @ArrayUnique({ message: ValidationMessages.MODULE_LIST() })
  @ArrayNotContains([FISCAL_MODULE], { message: ValidationMessages.FISCAL_IN_PLAN() })
  @Matches(MODULE_KEY, { each: true, message: ValidationMessages.MODULE_LIST() })
  modules: string[];
}

export class UpdatePlanDto {
  @ApiPropertyOptional()
  @ValidateIf(notUndefined)
  @trim()
  @IsString({ message: ValidationMessages.IS_STRING('O nome') })
  @IsNotEmpty({ message: ValidationMessages.REQUIRED('O nome') })
  @MaxLength(80, { message: ValidationMessages.MAX_LENGTH('O nome', 80) })
  name?: string;

  @ApiPropertyOptional({ type: Number, nullable: true })
  @IsOptional()
  @IsInt({ message: ValidationMessages.IS_INT('O tipo de empresa') })
  @Min(1, { message: ValidationMessages.MIN('O tipo de empresa', 1) })
  businessTypeId?: number | null;

  @ApiPropertyOptional()
  @ValidateIf(notUndefined)
  @IsNumber({ maxDecimalPlaces: 2 }, { message: ValidationMessages.MONEY('O preço') })
  @Min(0, { message: ValidationMessages.MIN('O preço', 0) })
  @Max(999999, { message: ValidationMessages.MAX('O preço', 999999) })
  price?: number;

  @ApiPropertyOptional({ type: [String] })
  @ValidateIf(notUndefined)
  @IsArray({ message: ValidationMessages.MODULE_LIST() })
  @ArrayUnique({ message: ValidationMessages.MODULE_LIST() })
  @ArrayNotContains([FISCAL_MODULE], { message: ValidationMessages.FISCAL_IN_PLAN() })
  @Matches(MODULE_KEY, { each: true, message: ValidationMessages.MODULE_LIST() })
  modules?: string[];

  @ApiPropertyOptional()
  @ValidateIf(notUndefined)
  @IsBoolean({ message: ValidationMessages.IS_BOOLEAN('O campo ativo') })
  active?: boolean;
}

export class PlanResponseDto {
  @ApiProperty() id: number;
  @ApiProperty() name: string;
  @ApiProperty({ type: Number, nullable: true }) businessTypeId: number | null;
  @ApiProperty({ type: String, nullable: true }) businessType: string | null;
  @ApiProperty() price: number;
  @ApiProperty({ type: [String] }) modules: string[];
  @ApiProperty() active: boolean;

  constructor(plan: SystemPlan & { businessType: SystemBusinessType | null }) {
    this.id = plan.id;
    this.name = plan.name;
    this.businessTypeId = plan.businessTypeId;
    this.businessType = plan.businessType?.code ?? null;
    this.price = Number(plan.price);
    this.modules = plan.modules as string[];
    this.active = plan.active;
  }
}
