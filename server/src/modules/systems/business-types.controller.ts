import { BadRequestException, Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser, type JwtPayload } from '../../common/decorators/current-user.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { Role } from '../../../generated/prisma/enums.js';
import { BusinessTypesService } from './business-types.service.js';
import { CreateBusinessTypeDto, UpdateBusinessTypeDto } from './dto/business-type.dto.js';

const IdPipe = new ParseIntPipe({ exceptionFactory: () => new BadRequestException('Identificador inválido') });
const toActor = (user: JwtPayload) => `admin:${user.sub}`;

@ApiTags('business-types')
@ApiBearerAuth()
@Roles(Role.admin)
@Controller('systems/:id/business-types')
export class BusinessTypesController {
  constructor(private readonly businessTypes: BusinessTypesService) {}

  @Get()
  findAll(@Param('id', IdPipe) id: number) {
    return this.businessTypes.findAll(id);
  }

  @Post()
  create(@Param('id', IdPipe) id: number, @Body() dto: CreateBusinessTypeDto, @CurrentUser() user: JwtPayload) {
    return this.businessTypes.create(id, dto, toActor(user));
  }

  @Patch(':typeId')
  update(
    @Param('id', IdPipe) id: number,
    @Param('typeId', IdPipe) typeId: number,
    @Body() dto: UpdateBusinessTypeDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.businessTypes.update(id, typeId, dto, toActor(user));
  }

  @Delete(':typeId')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', IdPipe) id: number, @Param('typeId', IdPipe) typeId: number, @CurrentUser() user: JwtPayload) {
    return this.businessTypes.remove(id, typeId, toActor(user));
  }
}
