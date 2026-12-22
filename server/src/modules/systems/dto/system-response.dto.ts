import { ApiProperty } from '@nestjs/swagger';
import { System } from '../../../../generated/prisma/client.js';

export class SystemResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'blue-erp' })
  code: string;

  @ApiProperty({ example: 'Blue ERP' })
  name: string;

  @ApiProperty({ example: true })
  active: boolean;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  constructor(system: System) {
    this.id = system.id;
    this.code = system.code;
    this.name = system.name;
    this.active = system.active;
    this.createdAt = system.createdAt;
    this.updatedAt = system.updatedAt;
  }
}