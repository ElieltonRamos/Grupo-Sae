import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';
import { lowerTrim, trim, ValidationMessages } from '../../../common/utils/validation.js';

export const MODULE_KEY = /^\/[a-z0-9-]+$/;
export const FISCAL_MODULE = '/fiscal';

export class SystemModuleDto {
  @ApiProperty({ example: '/produtos' })
  @lowerTrim()
  @Matches(MODULE_KEY, { message: ValidationMessages.MODULE_LIST() })
  key: string;

  @ApiProperty({ example: 'Produtos' })
  @trim()
  @IsString({ message: ValidationMessages.IS_STRING('O nome do módulo') })
  @IsNotEmpty({ message: ValidationMessages.REQUIRED('O nome do módulo') })
  @MaxLength(60, { message: ValidationMessages.MAX_LENGTH('O nome do módulo', 60) })
  label: string;
}
