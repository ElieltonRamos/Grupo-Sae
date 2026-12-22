import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsNotEmpty, IsObject, IsString, MaxLength } from 'class-validator';
import { trim, ValidationMessages } from '../../../common/utils/validation.js';
import { LicenseRequestDto } from './license-request.dto.js';

export class UsageReportDto extends LicenseRequestDto {
  @ApiProperty({ description: 'Data e hora do login no ERP (ISO 8601)', example: '2026-12-18T10:30:00.000Z' })
  @IsDateString({}, { message: ValidationMessages.IS_ISO_DATE('A data do login') })
  loginAt: string;

  @ApiProperty({ description: 'Versão do ERP', example: '1.4.2' })
  @trim()
  @IsString({ message: ValidationMessages.IS_STRING('A versão') })
  @IsNotEmpty({ message: ValidationMessages.REQUIRED('A versão') })
  @MaxLength(32, { message: ValidationMessages.MAX_LENGTH('A versão', 32) })
  version: string;

  @ApiProperty({ description: 'Tipo de negócio do ERP', example: 'RESTAURANTE' })
  @trim()
  @IsString({ message: ValidationMessages.IS_STRING('O tipo de negócio') })
  @IsNotEmpty({ message: ValidationMessages.REQUIRED('O tipo de negócio') })
  @MaxLength(32, { message: ValidationMessages.MAX_LENGTH('O tipo de negócio', 32) })
  businessType: string;

  @ApiProperty({
    description: 'Tabelas do ERP: quantidade de registros (inteiro ≥ 0; 0 = não utilizada)',
    example: { sales: 1520, products: 87, vehicles: 0 },
    type: 'object',
    additionalProperties: { type: 'integer', minimum: 0 },
  })
  @IsObject({ message: ValidationMessages.IS_OBJECT('O resumo de uso') })
  usage: Record<string, number>;
}
