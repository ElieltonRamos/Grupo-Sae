import { ApiProperty } from '@nestjs/swagger';

export class BackupResponseDto {
  @ApiProperty({ example: 'academia-blue_blue-erp_2026-12-22.sql.gz.enc' })
  fileName: string;

  @ApiProperty({ example: '2026-12-22' })
  date: string;

  @ApiProperty({ description: 'Tamanho em bytes', example: 524288 })
  size: number;

  @ApiProperty()
  updatedAt: Date;

  constructor(fileName: string, date: string, size: number, updatedAt: Date) {
    this.fileName = fileName;
    this.date = date;
    this.size = size;
    this.updatedAt = updatedAt;
  }
}