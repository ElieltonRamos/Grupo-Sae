import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';
import { lowerTrim, trim, ValidationMessages } from '../../../common/utils/validation.js';

export class CreateSystemDto {
  @ApiProperty({ description: 'Código único e imutável', example: 'blue-erp' })
  @lowerTrim()
  @IsString({ message: ValidationMessages.IS_STRING('O código') })
  @IsNotEmpty({ message: ValidationMessages.REQUIRED('O código') })
  @MaxLength(50, { message: ValidationMessages.MAX_LENGTH('O código', 50) })
  @Matches(/^[a-z0-9-]+$/, { message: ValidationMessages.SYSTEM_CODE('O código') })
  code: string;

  @ApiProperty({ description: 'Nome do sistema', example: 'Blue ERP', maxLength: 191 })
  @trim()
  @IsString({ message: ValidationMessages.IS_STRING('O nome') })
  @IsNotEmpty({ message: ValidationMessages.REQUIRED('O nome') })
  @MaxLength(191, { message: ValidationMessages.MAX_LENGTH('O nome', 191) })
  name: string;
}