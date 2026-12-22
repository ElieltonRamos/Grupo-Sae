import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';
import { IsDateOnly, ValidationMessages } from '../../../common/utils/validation.js';
import { Plan } from '../../../../generated/prisma/enums.js';

export class CreateLicenseDto {
  @ApiProperty({ description: 'Id do sistema', example: 1, minimum: 1 })
  @IsInt({ message: ValidationMessages.IS_INT('O sistema') })
  @Min(1, { message: ValidationMessages.MIN('O sistema', 1) })
  systemId: number;

  @ApiProperty({ description: 'Plano', enum: Plan, example: Plan.pro })
  @IsEnum(Plan, { message: ValidationMessages.IS_ENUM('O plano', Object.values(Plan)) })
  plan: Plan;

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