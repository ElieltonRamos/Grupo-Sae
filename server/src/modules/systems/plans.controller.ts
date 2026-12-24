import { BadRequestException, Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser, type JwtPayload } from '../../common/decorators/current-user.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { Role } from '../../../generated/prisma/enums.js';
import { CreatePlanDto, UpdatePlanDto } from './dto/plan.dto.js';
import { PlansService } from './plans.service.js';

const IdPipe = new ParseIntPipe({ exceptionFactory: () => new BadRequestException('Identificador inválido') });
const toActor = (user: JwtPayload) => `admin:${user.sub}`;

@ApiTags('plans')
@ApiBearerAuth()
@Roles(Role.admin)
@Controller('systems/:id/plans')
export class PlansController {
  constructor(private readonly plans: PlansService) {}

  @Get()
  findAll(@Param('id', IdPipe) id: number) {
    return this.plans.findAll(id);
  }

  @Post()
  create(@Param('id', IdPipe) id: number, @Body() dto: CreatePlanDto, @CurrentUser() user: JwtPayload) {
    return this.plans.create(id, dto, toActor(user));
  }

  @Patch(':planId')
  update(
    @Param('id', IdPipe) id: number,
    @Param('planId', IdPipe) planId: number,
    @Body() dto: UpdatePlanDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.plans.update(id, planId, dto, toActor(user));
  }

  @Delete(':planId')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', IdPipe) id: number, @Param('planId', IdPipe) planId: number, @CurrentUser() user: JwtPayload) {
    return this.plans.remove(id, planId, toActor(user));
  }
}
