import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CurrentUser, type JwtPayload } from '../../common/decorators/current-user.decorator.js';
import { ApiPaginatedResponse } from '../../common/decorators/api-paginated-response.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { Role } from '../../../generated/prisma/enums.js';
import { CreateSystemDto } from './dto/create-system.dto.js';
import { ListSystemsQueryDto } from './dto/list-systems-query.dto.js';
import { SystemResponseDto } from './dto/system-response.dto.js';
import { UpdateSystemDto } from './dto/update-system.dto.js';
import { SystemsService } from './systems.service.js';

const IdPipe = new ParseIntPipe({ exceptionFactory: () => new BadRequestException('Identificador inválido') });

const toActor = (user: JwtPayload) => `admin:${user.sub}`;

@ApiTags('systems')
@ApiBearerAuth()
@Roles(Role.admin)
@Controller('systems')
export class SystemsController {
  constructor(private readonly systemsService: SystemsService) {}

  @Get()
  @ApiOperation({ summary: 'Listar sistemas' })
  @ApiPaginatedResponse(SystemResponseDto)
  findAll(@Query() query: ListSystemsQueryDto) {
    return this.systemsService.findAll(query);
  }

  @Post()
  @ApiOperation({ summary: 'Criar sistema' })
  @ApiResponse({ status: HttpStatus.CREATED, type: SystemResponseDto })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Código já cadastrado' })
  create(@Body() dto: CreateSystemDto, @CurrentUser() user: JwtPayload) {
    return this.systemsService.create(dto, toActor(user));
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Editar ou inativar sistema' })
  @ApiResponse({ status: HttpStatus.OK, type: SystemResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Sistema não encontrado' })
  update(@Param('id', IdPipe) id: number, @Body() dto: UpdateSystemDto, @CurrentUser() user: JwtPayload) {
    return this.systemsService.update(id, dto, toActor(user));
  }
}