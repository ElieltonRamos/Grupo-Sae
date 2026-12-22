import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsInt, Max, Min, ValidateIf } from 'class-validator';
import { IsDateOnly, notUndefined, ValidationMessages } from '../../../common/utils/validation.js';
import { Plan } from '../../../../generated/prisma/enums.js';

export class UpdateLicenseDto {
  @ApiPropertyOptional({ description: 'Plano', enum: Plan, example: Plan.pro })
  @ValidateIf(notUndefined)
  @IsEnum(Plan, { message: ValidationMessages.IS_ENUM('O plano', Object.values(Plan)) })
  plan?: Plan;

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