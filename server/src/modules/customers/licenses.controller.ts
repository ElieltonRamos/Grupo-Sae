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
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CurrentUser, type JwtPayload } from '../../common/decorators/current-user.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { Role } from '../../../generated/prisma/enums.js';
import { CustomerLicenseResponseDto } from './dto/customer-license-response.dto.js';
import { CustomerUsageResponseDto } from './dto/customer-usage-response.dto.js';
import { UpdateLicenseDto } from './dto/update-license.dto.js';
import { LicensesService } from './licenses.service.js';

const IdPipe = new ParseIntPipe({ exceptionFactory: () => new BadRequestException('Identificador inválido') });

const toActor = (user: JwtPayload) => `admin:${user.sub}`;

@ApiTags('licenses')
@ApiBearerAuth()
@Roles(Role.admin)
@Controller('licenses')
export class LicensesController {
  constructor(private readonly licensesService: LicensesService) {}

  @Patch(':id')
  @ApiOperation({ summary: 'Editar licença' })
  @ApiResponse({ status: HttpStatus.OK, type: CustomerLicenseResponseDto })
  update(@Param('id', IdPipe) id: number, @Body() dto: UpdateLicenseDto, @CurrentUser() user: JwtPayload) {
    return this.licensesService.update(id, dto, toActor(user));
  }

  @Post(':id/renew')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Renovar para o mesmo dia do mês seguinte' })
  @ApiResponse({ status: HttpStatus.OK, type: CustomerLicenseResponseDto })
  renew(@Param('id', IdPipe) id: number, @CurrentUser() user: JwtPayload) {
    return this.licensesService.renew(id, toActor(user));
  }

  @Post(':id/inactivate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Inativar licença (bloqueio sem tolerância)' })
  @ApiResponse({ status: HttpStatus.OK, type: CustomerLicenseResponseDto })
  inactivate(@Param('id', IdPipe) id: number, @CurrentUser() user: JwtPayload) {
    return this.licensesService.setActive(id, false, toActor(user));
  }

  @Post(':id/reactivate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reativar licença' })
  @ApiResponse({ status: HttpStatus.OK, type: CustomerLicenseResponseDto })
  reactivate(@Param('id', IdPipe) id: number, @CurrentUser() user: JwtPayload) {
    return this.licensesService.setActive(id, true, toActor(user));
  }

  @Get(':id/usage')
  @ApiOperation({ summary: 'Utilização da licença (último envio)' })
  @ApiResponse({ status: HttpStatus.OK, type: CustomerUsageResponseDto, description: 'Vazio se não houver envio' })
  usage(@Param('id', IdPipe) id: number) {
    return this.licensesService.getUsage(id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Excluir licença inativa' })
  @ApiResponse({ status: HttpStatus.NO_CONTENT })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Licença não encontrada' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Licença ativa ou única do cliente' })
  remove(@Param('id', IdPipe) id: number, @CurrentUser() user: JwtPayload) {
    return this.licensesService.remove(id, toActor(user));
  }
}