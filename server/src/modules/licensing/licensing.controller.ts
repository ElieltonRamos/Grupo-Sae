import { Body, Controller, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { Public } from '../../common/decorators/public.decorator.js';
import { LicenseRequestDto } from './dto/license-request.dto.js';
import { LicenseResponseDto } from './dto/license-response.dto.js';
import { UsageReportDto } from './dto/usage-report.dto.js';
import { LicensingService } from './licensing.service.js';

const MINUTE_MS = 60_000;
const LICENSE_LIMIT = { default: { limit: 60, ttl: MINUTE_MS } };
const USAGE_LIMIT = { default: { limit: 20, ttl: MINUTE_MS } };

@ApiTags('licensing')
@Public()
@UseGuards(ThrottlerGuard)
@Controller()
export class LicensingController {
  constructor(private readonly licensingService: LicensingService) {}

  @Post('license')
  @HttpCode(HttpStatus.OK)
  @Throttle(LICENSE_LIMIT)
  @ApiOperation({ summary: 'Emitir o token de licença (consumido pelo ERP)' })
  @ApiResponse({ status: HttpStatus.OK, type: LicenseResponseDto })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'CNPJ inexistente ou chave inválida' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Cliente inativo' })
  license(@Body() dto: LicenseRequestDto) {
    return this.licensingService.issueToken(dto);
  }

  @Post('usage-report')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle(USAGE_LIMIT)
  @ApiOperation({ summary: 'Receber o resumo de utilização do ERP (aceita cliente inativo)' })
  @ApiResponse({ status: HttpStatus.NO_CONTENT })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'CNPJ inexistente ou chave inválida' })
  async usageReport(@Body() dto: UsageReportDto): Promise<void> {
    await this.licensingService.recordUsage(dto);
  }
}
