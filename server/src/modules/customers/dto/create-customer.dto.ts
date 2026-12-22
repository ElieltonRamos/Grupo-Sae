import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  Length,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  digits,
  digitsOrNull,
  trim,
  trimOrNull,
  ValidationMessages,
} from '../../../common/utils/validation.js';
import { CreateLicenseDto } from './create-license.dto.js';

export class CreateCustomerDto {
  @ApiProperty({ description: 'Nome do cliente', example: 'Academia Blue' })
  @trim()
  @IsString({ message: ValidationMessages.IS_STRING('O nome') })
  @IsNotEmpty({ message: ValidationMessages.REQUIRED('O nome') })
  @MaxLength(191, { message: ValidationMessages.MAX_LENGTH('O nome', 191) })
  name: string;

  @ApiProperty({ description: 'CNPJ (somente dígitos)', example: '12345678000199' })
  @digits()
  @IsString({ message: ValidationMessages.IS_STRING('O CNPJ') })
  @Length(14, 14, { message: ValidationMessages.EXACT_DIGITS('O CNPJ', 14) })
  cnpj: string;

  @ApiProperty({ type: [CreateLicenseDto] })
  @IsArray({ message: ValidationMessages.LICENSE_LIST() })
  @ArrayMinSize(1, { message: ValidationMessages.LICENSE_LIST() })
  @ArrayUnique((license: CreateLicenseDto) => license?.systemId, {
    message: ValidationMessages.LICENSE_UNIQUE_SYSTEM(),
  })
  @ValidateNested({ each: true, message: ValidationMessages.LICENSE_LIST() })
  @Type(() => CreateLicenseDto)
  licenses: CreateLicenseDto[];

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