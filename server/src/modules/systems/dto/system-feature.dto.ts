import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { trim, ValidationMessages } from '../../../common/utils/validation.js';

export class SystemFeatureDto {
  @ApiProperty({ example: 'Controle de estoque' })
  @trim()
  @IsString({ message: ValidationMessages.IS_STRING('O título') })
  @IsNotEmpty({ message: ValidationMessages.REQUIRED('O título') })
  @MaxLength(80, { message: ValidationMessages.MAX_LENGTH('O título', 80) })
  title: string;

  @ApiProperty({ example: 'Entradas, saídas e inventário' })
  @trim()
  @IsString({ message: ValidationMessages.IS_STRING('A descrição') })
  @IsNotEmpty({ message: ValidationMessages.REQUIRED('A descrição') })
  @MaxLength(300, { message: ValidationMessages.MAX_LENGTH('A descrição', 300) })
  description: string;
}