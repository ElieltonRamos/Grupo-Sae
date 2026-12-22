import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, Length, MaxLength } from 'class-validator';
import { digits, trim, ValidationMessages } from '../../../common/utils/validation.js';

export class LicenseRequestDto {
  @ApiProperty({ description: 'CNPJ da empresa (somente dígitos)', example: '12345678000199' })
  @digits()
  @IsString({ message: ValidationMessages.IS_STRING('O CNPJ') })
  @Length(14, 14, { message: ValidationMessages.EXACT_DIGITS('O CNPJ', 14) })
  cnpj: string;

  @ApiProperty({ description: 'Chave de licença', example: 'ABCDE-FGHJK-LMNPQ-RSTUV' })
  @trim()
  @IsString({ message: ValidationMessages.IS_STRING('A chave de licença') })
  @IsNotEmpty({ message: ValidationMessages.REQUIRED('A chave de licença') })
  @MaxLength(64, { message: ValidationMessages.MAX_LENGTH('A chave de licença', 64) })
  licenseKey: string;
}
