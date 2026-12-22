import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, Min, ValidateIf } from 'class-validator';
import { notUndefined, trim, ValidationMessages } from '../../../common/utils/validation.js';
import { SystemImage } from '../../../../generated/prisma/client.js';

const toBoolean = ({ value }: { value: unknown }): unknown =>
  value === 'true' ? true : value === 'false' ? false : value;

export class CreateSystemImageDto {
  @ApiProperty({ example: 'Tela de vendas' })
  @trim()
  @IsString({ message: ValidationMessages.IS_STRING('O texto alternativo') })
  @IsNotEmpty({ message: ValidationMessages.REQUIRED('O texto alternativo') })
  @MaxLength(160, { message: ValidationMessages.MAX_LENGTH('O texto alternativo', 160) })
  alt: string;

  @ApiPropertyOptional({ example: 0, minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: ValidationMessages.IS_INT('A ordem') })
  @Min(0, { message: ValidationMessages.MIN('A ordem', 0) })
  sortOrder?: number;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean({ message: ValidationMessages.IS_BOOLEAN('O campo capa') })
  isCover?: boolean;
}

export class UpdateSystemImageDto {
  @ApiPropertyOptional()
  @ValidateIf(notUndefined)
  @trim()
  @IsString({ message: ValidationMessages.IS_STRING('O texto alternativo') })
  @IsNotEmpty({ message: ValidationMessages.REQUIRED('O texto alternativo') })
  @MaxLength(160, { message: ValidationMessages.MAX_LENGTH('O texto alternativo', 160) })
  alt?: string;

  @ApiPropertyOptional({ minimum: 0 })
  @ValidateIf(notUndefined)
  @IsInt({ message: ValidationMessages.IS_INT('A ordem') })
  @Min(0, { message: ValidationMessages.MIN('A ordem', 0) })
  sortOrder?: number;

  @ApiPropertyOptional()
  @ValidateIf(notUndefined)
  @IsBoolean({ message: ValidationMessages.IS_BOOLEAN('O campo capa') })
  isCover?: boolean;
}

export class SystemImageResponseDto {
  @ApiProperty()
  id: number;

  @ApiProperty({ example: '/api/public/images/uuid.webp' })
  url: string;

  @ApiProperty()
  alt: string;

  @ApiProperty()
  sortOrder: number;

  @ApiProperty()
  isCover: boolean;

  constructor(image: SystemImage) {
    this.id = image.id;
    this.url = `/api/public/images/${image.fileName}`;
    this.alt = image.alt;
    this.sortOrder = image.sortOrder;
    this.isCover = image.isCover;
  }
}