import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { trimOrNull, ValidationMessages } from '../../../common/utils/validation.js';
import { SystemInstaller } from '../../../../generated/prisma/client.js';

export class UploadInstallerDto {
  @ApiPropertyOptional({ type: String, nullable: true, example: '1.4.2' })
  @IsOptional()
  @trimOrNull()
  @IsString({ message: ValidationMessages.IS_STRING('A versão') })
  @MaxLength(32, { message: ValidationMessages.MAX_LENGTH('A versão', 32) })
  version?: string | null;
}

export class SystemInstallerResponseDto {
  @ApiProperty() id: number;
  @ApiProperty({ example: 'blue-erp-setup.zip' }) name: string;
  @ApiProperty({ type: String, nullable: true }) version: string | null;
  @ApiProperty({ description: 'Tamanho em bytes' }) size: number;
  @ApiProperty() sha256: string;
  @ApiProperty() updatedAt: Date;

  constructor(installer: SystemInstaller) {
    this.id = installer.id;
    this.name = installer.name;
    this.version = installer.version;
    this.size = installer.size;
    this.sha256 = installer.sha256;
    this.updatedAt = installer.updatedAt;
  }
}