import { Module } from '@nestjs/common';
import { SystemsController } from './systems.controller.js';
import { SystemsService } from './systems.service.js';
import { SystemImagesService } from './system-images.service.js';
import { PublicProductsController } from './public-products.controller.js';

@Module({
  controllers: [SystemsController, PublicProductsController],
  providers: [SystemsService, SystemImagesService],
})
export class SystemsModule {}