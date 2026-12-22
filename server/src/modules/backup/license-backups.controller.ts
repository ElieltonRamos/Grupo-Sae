import { BadRequestException, Controller, Get, Param, ParseIntPipe, StreamableFile } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiProduces, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CurrentUser, type JwtPayload } from '../../common/decorators/current-user.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { Role } from '../../../generated/prisma/enums.js';
import { BackupService } from './backup.service.js';
import { BackupResponseDto } from './dto/backup-response.dto.js';

const IdPipe = new ParseIntPipe({ exceptionFactory: () => new BadRequestException('Identificador inválido') });

@ApiTags('backups')
@ApiBearerAuth()
@Roles(Role.admin)
@Controller('licenses/:id/backups')
export class LicenseBackupsController {
  constructor(private readonly backupService: BackupService) {}

  @Get()
  @ApiOperation({ summary: 'Listar backups da licença' })
  @ApiResponse({ status: 200, type: [BackupResponseDto] })
  findAll(@Param('id', IdPipe) id: number) {
    return this.backupService.findAll(id);
  }

  @Get(':fileName')
  @ApiOperation({ summary: 'Baixar um backup' })
  @ApiProduces('application/octet-stream')
  async download(
    @Param('id', IdPipe) id: number,
    @Param('fileName') fileName: string,
    @CurrentUser() user: JwtPayload,
  ) {
    const backup = await this.backupService.download(id, fileName, `admin:${user.sub}`);

    return new StreamableFile(backup.stream, {
      type: 'application/octet-stream',
      disposition: `attachment; filename="${backup.fileName}"`,
      length: backup.size,
    });
  }
}