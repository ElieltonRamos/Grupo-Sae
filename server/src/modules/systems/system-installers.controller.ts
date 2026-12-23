import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiProduces, ApiTags } from '@nestjs/swagger';
import { CurrentUser, type JwtPayload } from '../../common/decorators/current-user.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { Role } from '../../../generated/prisma/enums.js';
import { UploadInstallerDto } from './dto/system-installer.dto.js';
import { InstallerUploadInterceptor } from './installer-upload.interceptor.js';
import { SystemInstallersService, type UploadedInstaller } from './system-installers.service.js';

const IdPipe = new ParseIntPipe({ exceptionFactory: () => new BadRequestException('Identificador inválido') });

const toActor = (user: JwtPayload) => `admin:${user.sub}`;

@ApiTags('installers')
@ApiBearerAuth()
@Roles(Role.admin)
@Controller('systems/:id/installers')
export class SystemInstallersController {
  constructor(private readonly installers: SystemInstallersService) {}

  @Get()
  @ApiOperation({ summary: 'Listar instaladores do sistema' })
  findAll(@Param('id', IdPipe) id: number) {
    return this.installers.findAll(id);
  }

  @Post()
  @UseInterceptors(InstallerUploadInterceptor)
  @ApiOperation({ summary: 'Enviar instalador (.zip); mesmo nome substitui' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: { file: { type: 'string', format: 'binary' }, version: { type: 'string' } },
    },
  })
  upload(
    @Param('id', IdPipe) id: number,
    @Body() dto: UploadInstallerDto,
    @CurrentUser() user: JwtPayload,
    @UploadedFile() file?: UploadedInstaller,
  ) {
    return this.installers.upload(id, dto, file, toActor(user));
  }

  @Get(':installerId/download')
  @ApiOperation({ summary: 'Baixar instalador' })
  @ApiProduces('application/zip')
  async download(
    @Param('id', IdPipe) id: number,
    @Param('installerId', IdPipe) installerId: number,
    @CurrentUser() user: JwtPayload,
  ) {
    const file = await this.installers.download(id, installerId, toActor(user));

    return new StreamableFile(file.stream, {
      type: 'application/zip',
      disposition: `attachment; filename="${file.name}"`,
      length: file.size,
    });
  }

  @Delete(':installerId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Excluir instalador' })
  remove(
    @Param('id', IdPipe) id: number,
    @Param('installerId', IdPipe) installerId: number,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.installers.remove(id, installerId, toActor(user));
  }
}