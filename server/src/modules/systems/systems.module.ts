import { Module } from '@nestjs/common';
import { SystemsController } from './systems.controller.js';
import { SystemsService } from './systems.service.js';
import { SystemImagesService } from './system-images.service.js';
import { SystemInstallersService } from './system-installers.service.js';
import { PublicProductsController } from './public-products.controller.js';
import { SystemInstallersController } from './system-installers.controller.js';

@Module({
  controllers: [SystemsController, PublicProductsController, SystemInstallersController],
  providers: [SystemsService, SystemImagesService, SystemInstallersService],
})
export class SystemsModule {}