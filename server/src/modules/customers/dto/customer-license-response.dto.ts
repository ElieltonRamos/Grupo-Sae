import { ApiProperty } from '@nestjs/swagger';
import { toDateOnly } from '../../../common/utils/date-utils.js';
import { getLicenseStatus, LICENSE_STATUSES, type LicenseStatus } from '../license-status.js';
import { getModules, getMonthlyPrice, type LicenseWithRelations } from '../license-pricing.js';

export class CustomerLicenseResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 1 })
  systemId: number;

  @ApiProperty({ example: 'blue-erp' })
  systemCode: string;

  @ApiProperty({ example: 'Blue ERP' })
  systemName: string;

  @ApiProperty({ example: 1 })
  planId: number;

  @ApiProperty({ example: 'Delivery' })
  planName: string;

  @ApiProperty({ type: String, nullable: true })
  businessType: string | null;

  @ApiProperty({ example: true })
  fiscal: boolean;

  @ApiProperty({ example: 80 })
  fiscalPrice: number;

  @ApiProperty({ type: Number, nullable: true })
  customPrice: number | null;

  @ApiProperty({ type: [String], nullable: true })
  customModules: string[] | null;

  @ApiProperty({ type: [String] })
  modules: string[];

  @ApiProperty({ example: 230 })
  monthlyPrice: number;

  @ApiProperty({ example: 'ABCDE-FGHJK-LMNPQ-RSTUV' })
  licenseKey: string;

  @ApiProperty({ example: '2027-01-31' })
  validUntil: string;

  @ApiProperty({ example: 5 })
  graceDays: number;

  @ApiProperty({ enum: LICENSE_STATUSES, example: 'active' })
  status: LicenseStatus;

  @ApiProperty({ type: Number, nullable: true, example: 30 })
  daysRemaining: number | null;

  @ApiProperty({ example: true })
  active: boolean;

  constructor(license: LicenseWithRelations, now: Date = new Date()) {
    const { status, daysRemaining } = getLicenseStatus(license, now);

    this.id = license.id;
    this.systemId = license.systemId;
    this.systemCode = license.system.code;
    this.systemName = license.system.name;
    this.planId = license.planId;
    this.planName = license.plan.name;
    this.businessType = license.plan.businessType?.code ?? null;
    this.fiscal = license.fiscal;
    this.fiscalPrice = Number(license.fiscalPrice);
    this.customPrice = license.customPrice === null ? null : Number(license.customPrice);
    this.customModules = license.customModules as string[] | null;
    this.modules = getModules(license);
    this.monthlyPrice = getMonthlyPrice(license);
    this.licenseKey = license.licenseKey;
    this.validUntil = toDateOnly(license.validUntil);
    this.graceDays = license.graceDays;
    this.status = status;
    this.daysRemaining = daysRemaining;
    this.active = license.active;
  }
}
