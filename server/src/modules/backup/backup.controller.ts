import { Body, Controller, Post, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiBody, ApiConsumes, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { Public } from '../../common/decorators/public.decorator.js';
import { LicenseRequestDto } from '../licensing/dto/license-request.dto.js';
import { BackupFileInterceptor } from './backup-file.interceptor.js';
import { BackupService, type UploadedBackup } from './backup.service.js';
import { BackupResponseDto } from './dto/backup-response.dto.js';

@ApiTags('backups')
@Public()
@UseGuards(ThrottlerGuard)
@Controller('backups')
export class BackupController {
  constructor(private readonly backupService: BackupService) {}

  @Post()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @UseInterceptors(BackupFileInterceptor)
  @ApiOperation({ summary: 'Receber o backup cifrado do cliente' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['cnpj', 'licenseKey', 'file'],
      properties: {
        cnpj: { type: 'string', example: '12345678000199' },
        licenseKey: { type: 'string', example: 'ABCDE-FGHJK-LMNPQ-RSTUV' },
        file: { type: 'string', format: 'binary' },
      },
    },
  })
  @ApiResponse({ status: 201, type: BackupResponseDto })
  @ApiResponse({ status: 401, description: 'CNPJ ou chave inválidos' })
  @ApiResponse({ status: 403, description: 'Licença inativa' })
  @ApiResponse({ status: 413, description: 'Arquivo maior que 10 MB' })
  upload(@Body() dto: LicenseRequestDto, @UploadedFile() file?: UploadedBackup) {
    return this.backupService.upload(dto, file);
  }
}