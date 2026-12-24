import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsString, Matches, MaxLength, ValidateIf } from 'class-validator';
import { notUndefined, trim, upperOrNull, ValidationMessages } from '../../../common/utils/validation.js';
import { SystemBusinessType } from '../../../../generated/prisma/client.js';

export class CreateBusinessTypeDto {
  @ApiProperty({ example: 'MERCADO' })
  @upperOrNull()
  @IsString({ message: ValidationMessages.REQUIRED('O código') })
  @MaxLength(30, { message: ValidationMessages.MAX_LENGTH('O código', 30) })
  @Matches(/^[A-Z0-9_]+$/, { message: ValidationMessages.BUSINESS_TYPE_CODE('O código') })
  code: string;

  @ApiProperty({ example: 'Mercado' })
  @trim()
  @IsString({ message: ValidationMessages.IS_STRING('O nome') })
  @IsNotEmpty({ message: ValidationMessages.REQUIRED('O nome') })
  @MaxLength(60, { message: ValidationMessages.MAX_LENGTH('O nome', 60) })
  name: string;
}

export class UpdateBusinessTypeDto {
  @ApiPropertyOptional()
  @ValidateIf(notUndefined)
  @trim()
  @IsString({ message: ValidationMessages.IS_STRING('O nome') })
  @IsNotEmpty({ message: ValidationMessages.REQUIRED('O nome') })
  @MaxLength(60, { message: ValidationMessages.MAX_LENGTH('O nome', 60) })
  name?: string;

  @ApiPropertyOptional()
  @ValidateIf(notUndefined)
  @IsBoolean({ message: ValidationMessages.IS_BOOLEAN('O campo ativo') })
  active?: boolean;
}

export class BusinessTypeResponseDto {
  @ApiProperty() id: number;
  @ApiProperty() code: string;
  @ApiProperty() name: string;
  @ApiProperty() active: boolean;

  constructor(type: SystemBusinessType) {
    this.id = type.id;
    this.code = type.code;
    this.name = type.name;
    this.active = type.active;
  }
}
