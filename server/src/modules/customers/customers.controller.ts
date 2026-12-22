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
import { CreateCustomerDto } from './dto/create-customer.dto.js';
import { CreateLicenseDto } from './dto/create-license.dto.js';
import { CustomerLicenseResponseDto } from './dto/customer-license-response.dto.js';
import { CustomerResponseDto } from './dto/customer-response.dto.js';
import { CustomersSummaryResponseDto } from './dto/customers-summary-response.dto.js';
import { ListCustomersQueryDto } from './dto/list-customers-query.dto.js';
import { UpdateCustomerDto } from './dto/update-customer.dto.js';
import { CustomersService } from './customers.service.js';
import { LicensesService } from './licenses.service.js';

const IdPipe = new ParseIntPipe({ exceptionFactory: () => new BadRequestException('Identificador inválido') });

const toActor = (user: JwtPayload) => `admin:${user.sub}`;

@ApiTags('customers')
@ApiBearerAuth()
@Roles(Role.admin)
@Controller('customers')
export class CustomersController {
  constructor(
    private readonly customersService: CustomersService,
    private readonly licensesService: LicensesService,
  ) {}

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

  @Post(':id/licenses')
  @ApiOperation({ summary: 'Adicionar licença ao cliente' })
  @ApiResponse({ status: HttpStatus.CREATED, type: CustomerLicenseResponseDto })
  addLicense(@Param('id', IdPipe) id: number, @Body() dto: CreateLicenseDto, @CurrentUser() user: JwtPayload) {
    return this.licensesService.add(id, dto, toActor(user));
  }
}