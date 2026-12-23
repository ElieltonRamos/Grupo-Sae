import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { trim, ValidationMessages } from '../../../common/utils/validation.js';

export class SystemInstallStepDto {
  @ApiProperty({ example: 'Extraia o arquivo' })
  @trim()
  @IsString({ message: ValidationMessages.IS_STRING('O título') })
  @IsNotEmpty({ message: ValidationMessages.REQUIRED('O título') })
  @MaxLength(80, { message: ValidationMessages.MAX_LENGTH('O título', 80) })
  title: string;

  @ApiProperty({ example: 'Clique com o botão direito e escolha Extrair tudo' })
  @trim()
  @IsString({ message: ValidationMessages.IS_STRING('A descrição') })
  @IsNotEmpty({ message: ValidationMessages.REQUIRED('A descrição') })
  @MaxLength(1000, { message: ValidationMessages.MAX_LENGTH('A descrição', 1000) })
  description: string;
}