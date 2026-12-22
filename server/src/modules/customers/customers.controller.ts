import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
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
import { CustomersService } from './customers.service.js';
import { CreateCustomerDto } from './dto/create-customer.dto.js';
import { CustomerResponseDto } from './dto/customer-response.dto.js';
import { CustomersSummaryResponseDto } from './dto/customers-summary-response.dto.js';
import { ListCustomersQueryDto } from './dto/list-customers-query.dto.js';
import { UpdateCustomerDto } from './dto/update-customer.dto.js';
import { Role } from '../../../generated/prisma/enums.js';
import { CustomerUsageResponseDto } from './dto/customer-usage-response.dto.js';

const IdPipe = new ParseIntPipe({ exceptionFactory: () => new BadRequestException('Identificador inválido') });

const toActor = (user: JwtPayload) => `admin:${user.sub}`;

@ApiTags('customers')
@ApiBearerAuth()
@Roles(Role.admin)
@Controller('customers')
export class CustomersController {
  constructor(private readonly customersService: CustomersService) {}

  @Get()
  @ApiOperation({ summary: 'Listar clientes com busca, filtros e ordenação' })
  @ApiPaginatedResponse(CustomerResponseDto)
  findAll(@Query() query: ListCustomersQueryDto) {
    return this.customersService.findAll(query);
  }

  @Get('summary')
  @ApiOperation({ summary: 'Resumo para os cards do painel' })
  @ApiResponse({ status: HttpStatus.OK, type: CustomersSummaryResponseDto })
  summary() {
    return this.customersService.summary();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Buscar cliente por id' })
  @ApiResponse({ status: HttpStatus.OK, type: CustomerResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Cliente não encontrado' })
  findOne(@Param('id', IdPipe) id: number) {
    return this.customersService.findOne(id);
  }

  @Get(':id/usage')
  @ApiOperation({ summary: 'Utilização do cliente (último envio)' })
  @ApiResponse({
    status: HttpStatus.OK,
    type: CustomerUsageResponseDto,
    description: 'Corpo vazio se não houver envio',
  })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Cliente não encontrado' })
  usage(@Param('id', IdPipe) id: number) {
    return this.customersService.getUsage(id);
  }

  @Post()
  @ApiOperation({ summary: 'Criar cliente (a chave de licença é gerada pelo servidor)' })
  @ApiResponse({ status: HttpStatus.CREATED, type: CustomerResponseDto })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'CNPJ já cadastrado' })
  create(@Body() dto: CreateCustomerDto, @CurrentUser() user: JwtPayload) {
    return this.customersService.create(dto, toActor(user));
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Editar cliente' })
  @ApiResponse({ status: HttpStatus.OK, type: CustomerResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Cliente não encontrado' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'CNPJ já cadastrado' })
  update(@Param('id', IdPipe) id: number, @Body() dto: UpdateCustomerDto, @CurrentUser() user: JwtPayload) {
    return this.customersService.update(id, dto, toActor(user));
  }

  @Post(':id/renew')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Renovar licença para o mesmo dia do mês seguinte' })
  @ApiResponse({ status: HttpStatus.OK, type: CustomerResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Cliente não encontrado' })
  renew(@Param('id', IdPipe) id: number, @CurrentUser() user: JwtPayload) {
    return this.customersService.renew(id, toActor(user));
  }

  @Post(':id/inactivate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Inativar cliente (bloqueio imediato, sem tolerância)' })
  @ApiResponse({ status: HttpStatus.OK, type: CustomerResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Cliente não encontrado' })
  inactivate(@Param('id', IdPipe) id: number, @CurrentUser() user: JwtPayload) {
    return this.customersService.setActive(id, false, toActor(user));
  }

  @Post(':id/reactivate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reativar cliente' })
  @ApiResponse({ status: HttpStatus.OK, type: CustomerResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Cliente não encontrado' })
  reactivate(@Param('id', IdPipe) id: number, @CurrentUser() user: JwtPayload) {
    return this.customersService.setActive(id, true, toActor(user));
  }
}
