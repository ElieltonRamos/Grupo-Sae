import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsString, MaxLength, ValidateIf } from 'class-validator';
import { notUndefined, trim, ValidationMessages } from '../../../common/utils/validation.js';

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
}