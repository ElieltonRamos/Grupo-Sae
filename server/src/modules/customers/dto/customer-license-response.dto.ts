import { ApiProperty } from '@nestjs/swagger';
import { toDateOnly } from '../../../common/utils/date-utils.js';
import { getLicenseStatus, LICENSE_STATUSES, type LicenseStatus } from '../license-status.js';
import { Plan } from '../../../../generated/prisma/enums.js';
import { License, System } from '../../../../generated/prisma/client.js';

export class CustomerLicenseResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 1 })
  systemId: number;

  @ApiProperty({ example: 'blue-erp' })
  systemCode: string;

  @ApiProperty({ example: 'Blue ERP' })
  systemName: string;

  @ApiProperty({ enum: Plan, example: Plan.pro })
  plan: Plan;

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

  constructor(license: License & { system: System }, now: Date = new Date()) {
    const { status, daysRemaining } = getLicenseStatus(license, now);

    this.id = license.id;
    this.systemId = license.systemId;
    this.systemCode = license.system.code;
    this.systemName = license.system.name;
    this.plan = license.plan;
    this.licenseKey = license.licenseKey;
    this.validUntil = toDateOnly(license.validUntil);
    this.graceDays = license.graceDays;
    this.status = status;
    this.daysRemaining = daysRemaining;
    this.active = license.active;
  }
}