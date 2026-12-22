import { Controller, Get, Header, Param, StreamableFile } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator.js';
import { PublicProductDto } from './dto/public-product.dto.js';
import { SystemImagesService } from './system-images.service.js';
import { SystemsService } from './systems.service.js';

@ApiTags('public')
@Public()
@Controller('public')
export class PublicProductsController {
  constructor(
    private readonly systemsService: SystemsService,
    private readonly images: SystemImagesService,
  ) {}

  @Get('products')
  @ApiOperation({ summary: 'Produtos publicados' })
  @ApiResponse({ status: 200, type: [PublicProductDto] })
  findAll() {
    return this.systemsService.findPublished();
  }

  @Get('products/:code')
  @ApiOperation({ summary: 'Produto publicado por código' })
  @ApiResponse({ status: 200, type: PublicProductDto })
  findOne(@Param('code') code: string) {
    return this.systemsService.findPublishedByCode(code);
  }

  @Get('images/:fileName')
  @Header('Cache-Control', 'public, max-age=31536000, immutable')
  async image(@Param('fileName') fileName: string) {
    const { stream, type, length } = await this.images.open(fileName);
    return new StreamableFile(stream, { type, length });
  }
}