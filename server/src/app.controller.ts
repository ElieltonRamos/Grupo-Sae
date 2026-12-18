import { Controller, Get, Header } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { AppService } from './app.service.js';
import { Public } from './common/decorators/public.decorator.js';
import { renderStatusPage } from './common/utils/status-page.js';

@ApiExcludeController()
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Public()
  @Get()
  @Header('Content-Type', 'text/html; charset=utf-8')
  async status(): Promise<string> {
    return renderStatusPage(await this.appService.getStatus());
  }
}
