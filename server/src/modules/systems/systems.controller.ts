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
  Put,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CurrentUser, type JwtPayload } from '../../common/decorators/current-user.decorator.js';
import { ApiPaginatedResponse } from '../../common/decorators/api-paginated-response.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { Role } from '../../../generated/prisma/enums.js';
import { CreateSystemDto } from './dto/create-system.dto.js';
import { CreateSystemImageDto, UpdateSystemImageDto } from './dto/system-image.dto.js';
import { ListSystemsQueryDto } from './dto/list-systems-query.dto.js';
import { SystemResponseDto } from './dto/system-response.dto.js';
import { UpdateSystemDto } from './dto/update-system.dto.js';
import { ImageUploadInterceptor } from './image-upload.interceptor.js';
import { SystemImagesService, type UploadedImage } from './system-images.service.js';
import { SystemsService } from './systems.service.js';

const IdPipe = new ParseIntPipe({ exceptionFactory: () => new BadRequestException('Identificador inválido') });

const toActor = (user: JwtPayload) => `admin:${user.sub}`;

@ApiTags('systems')
@ApiBearerAuth()
@Roles(Role.admin)
@Controller('systems')
export class SystemsController {
  constructor(
    private readonly systemsService: SystemsService,
    private readonly images: SystemImagesService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Listar sistemas' })
  @ApiPaginatedResponse(SystemResponseDto)
  findAll(@Query() query: ListSystemsQueryDto) {
    return this.systemsService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Buscar sistema' })
  @ApiResponse({ status: HttpStatus.OK, type: SystemResponseDto })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Sistema não encontrado' })
  findOne(@Param('id', IdPipe) id: number) {
    return this.systemsService.findOne(id);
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

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Excluir sistema sem licenças' })
  @ApiResponse({ status: HttpStatus.NO_CONTENT })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Sistema com licenças não pode ser excluído. Inative-o' })
  remove(@Param('id', IdPipe) id: number, @CurrentUser() user: JwtPayload) {
    return this.systemsService.remove(id, toActor(user));
  }

  @Put(':id/logo')
  @UseInterceptors(ImageUploadInterceptor)
  @ApiConsumes('multipart/form-data')
  @ApiBody({ schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } } })
  setLogo(@Param('id', IdPipe) id: number, @CurrentUser() user: JwtPayload, @UploadedFile() file?: UploadedImage) {
    return this.images.setLogo(id, file, toActor(user));
  }

  @Delete(':id/logo')
  @HttpCode(HttpStatus.NO_CONTENT)
  removeLogo(@Param('id', IdPipe) id: number, @CurrentUser() user: JwtPayload) {
    return this.images.removeLogo(id, toActor(user));
  }

  @Post(':id/images')
  @UseInterceptors(ImageUploadInterceptor)
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file', 'alt'],
      properties: {
        file: { type: 'string', format: 'binary' },
        alt: { type: 'string' },
        sortOrder: { type: 'integer' },
        isCover: { type: 'boolean' },
      },
    },
  })
  @ApiOperation({ summary: 'Adicionar imagem ao sistema' })
  @ApiResponse({ status: HttpStatus.CREATED, type: 'SystemImageResponseDto' })
  addImage(
    @Param('id', IdPipe) id: number,
    @Body() dto: CreateSystemImageDto,
    @CurrentUser() user: JwtPayload,
    @UploadedFile() file?: UploadedImage,
  ) {
    return this.images.create(id, dto, file, toActor(user));
  }

  @Patch(':id/images/:imageId')
  @ApiOperation({ summary: 'Editar imagem do sistema' })
  @ApiResponse({ status: HttpStatus.OK, type: 'SystemImageResponseDto' })
  updateImage(
    @Param('id', IdPipe) id: number,
    @Param('imageId', IdPipe) imageId: number,
    @Body() dto: UpdateSystemImageDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.images.update(id, imageId, dto, toActor(user));
  }

  @Delete(':id/images/:imageId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Excluir imagem do sistema' })
  @ApiResponse({ status: HttpStatus.NO_CONTENT })
  removeImage(
    @Param('id', IdPipe) id: number,
    @Param('imageId', IdPipe) imageId: number,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.images.remove(id, imageId, toActor(user));
  }
}