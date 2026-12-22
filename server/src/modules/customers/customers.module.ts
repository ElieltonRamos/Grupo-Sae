import { Module } from '@nestjs/common';
import { CustomersController } from './customers.controller.js';
import { CustomersService } from './customers.service.js';
import { LicensesController } from './licenses.controller.js';
import { LicensesService } from './licenses.service.js';

@Module({
  controllers: [CustomersController, LicensesController],
  providers: [CustomersService, LicensesService],
})
export class CustomersModule {}