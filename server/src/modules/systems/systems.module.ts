import { Module } from '@nestjs/common';
import { SystemsController } from './systems.controller.js';
import { SystemsService } from './systems.service.js';
import { SystemImagesService } from './system-images.service.js';
import { SystemInstallersService } from './system-installers.service.js';
import { PublicProductsController } from './public-products.controller.js';
import { SystemInstallersController } from './system-installers.controller.js';
import { PlansController } from './plans.controller.js';
import { BusinessTypesController } from './business-types.controller.js';
import { PlansService } from './plans.service.js';
import { BusinessTypesService } from './business-types.service.js';

@Module({
  controllers: [SystemsController, PublicProductsController, SystemInstallersController, PlansController, BusinessTypesController],
  providers: [SystemsService, SystemImagesService, SystemInstallersService, PlansService, BusinessTypesService],
})
export class SystemsModule {}