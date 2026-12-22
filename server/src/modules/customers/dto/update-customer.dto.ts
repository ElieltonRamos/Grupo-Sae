import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Length,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import {
  digits,
  digitsOrNull,
  IsDateOnly,
  notUndefined,
  trim,
  trimOrNull,
  ValidationMessages,
} from '../../../common/utils/validation.js';
import { Plan } from '../../../../generated/prisma/enums.js';

export class UpdateCustomerDto {
  @ApiPropertyOptional({ description: 'Nome do cliente', example: 'Academia Blue' })
  @ValidateIf(notUndefined)
  @trim()
  @IsString({ message: ValidationMessages.IS_STRING('O nome') })
  @IsNotEmpty({ message: ValidationMessages.REQUIRED('O nome') })
  @MaxLength(191, { message: ValidationMessages.MAX_LENGTH('O nome', 191) })
  name?: string;

  @ApiPropertyOptional({ description: 'CNPJ (somente dígitos)', example: '12345678000199' })
  @ValidateIf(notUndefined)
  @digits()
  @IsString({ message: ValidationMessages.IS_STRING('O CNPJ') })
  @Length(14, 14, { message: ValidationMessages.EXACT_DIGITS('O CNPJ', 14) })
  cnpj?: string;

  @ApiPropertyOptional({ description: 'Plano', enum: Plan, example: Plan.pro })
  @ValidateIf(notUndefined)
  @IsEnum(Plan, { message: ValidationMessages.IS_ENUM('O plano', Object.values(Plan)) })
  plan?: Plan;

  @ApiPropertyOptional({
    description: 'Último dia de validade (AAAA-MM-DD, vence no fim do dia)',
    example: '2027-01-31',
  })
  @ValidateIf(notUndefined)
  @IsDateOnly({ message: ValidationMessages.IS_DATE_ONLY('A validade') })
  validUntil?: string;

  @ApiPropertyOptional({ description: 'Dias de tolerância após o vencimento', example: 5, minimum: 0, maximum: 365 })
  @ValidateIf(notUndefined)
  @IsInt({ message: ValidationMessages.IS_INT('A tolerância') })
  @Min(0, { message: ValidationMessages.MIN('A tolerância', 0) })
  @Max(365, { message: ValidationMessages.MAX('A tolerância', 365) })
  graceDays?: number;

  @ApiPropertyOptional({ description: 'Cliente de teste/homologação', example: false })
  @ValidateIf(notUndefined)
  @IsBoolean({ message: ValidationMessages.IS_BOOLEAN('O campo cliente de teste') })
  isTest?: boolean;

  @ApiPropertyOptional({ description: 'Nome do contato', example: 'Maria', type: String, nullable: true })
  @IsOptional()
  @trimOrNull()
  @IsString({ message: ValidationMessages.IS_STRING('O contato') })
  @MaxLength(191, { message: ValidationMessages.MAX_LENGTH('O contato', 191) })
  contactName?: string | null;

  @ApiPropertyOptional({
    description: 'Telefone (somente dígitos)',
    example: '38988663580',
    type: String,
    nullable: true,
  })
  @IsOptional()
  @digitsOrNull()
  @IsString({ message: ValidationMessages.IS_STRING('O telefone') })
  @MaxLength(20, { message: ValidationMessages.MAX_LENGTH('O telefone', 20) })
  phone?: string | null;

  @ApiPropertyOptional({
    description: 'Email de contato',
    example: 'contato@cliente.com.br',
    type: String,
    nullable: true,
  })
  @IsOptional()
  @trimOrNull()
  @IsEmail({}, { message: ValidationMessages.IS_EMAIL('O email') })
  @MaxLength(191, { message: ValidationMessages.MAX_LENGTH('O email', 191) })
  email?: string | null;

  @ApiPropertyOptional({ description: 'Observações', example: 'Paga todo dia 10', type: String, nullable: true })
  @IsOptional()
  @trimOrNull()
  @IsString({ message: ValidationMessages.IS_STRING('As observações') })
  @MaxLength(2000, { message: ValidationMessages.MAX_LENGTH('As observações', 2000) })
  notes?: string | null;
}
