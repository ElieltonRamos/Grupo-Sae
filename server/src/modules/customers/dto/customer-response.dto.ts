import { ApiProperty } from '@nestjs/swagger';
import { formatCnpj } from '../../../common/utils/cnpj.js';
import { toDateOnly } from '../../../common/utils/date-utils.js';
import { getLicenseStatus, LICENSE_STATUSES, type LicenseStatus } from '../license-status.js';
import { Plan } from '../../../../generated/prisma/enums.js';
import { Customer } from '../../../../generated/prisma/client.js';

export class CustomerResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'Academia Blue' })
  name: string;

  @ApiProperty({ description: 'CNPJ formatado', example: '12.345.678/0001-99' })
  cnpj: string;

  @ApiProperty({ enum: Plan, example: Plan.pro })
  plan: Plan;

  @ApiProperty({ description: 'Chave de licença (para o botão copiar)', example: 'ABCDE-FGHJK-LMNPQ-RSTUV' })
  licenseKey: string;

  @ApiProperty({ description: 'Último dia de validade (AAAA-MM-DD)', example: '2027-01-31' })
  validUntil: string;

  @ApiProperty({ description: 'Dias de tolerância após o vencimento', example: 5 })
  graceDays: number;

  @ApiProperty({ description: 'Situação calculada da licença', enum: LICENSE_STATUSES, example: 'active' })
  status: LicenseStatus;

  @ApiProperty({
    description: 'Dias até o vencimento (active/expiring) ou até o bloqueio (grace); 0 = último dia',
    example: 30,
    type: Number,
    nullable: true,
  })
  daysRemaining: number | null;

  @ApiProperty({ example: true })
  active: boolean;

  @ApiProperty({ example: false })
  isTest: boolean;

  @ApiProperty({ type: String, nullable: true, example: 'Maria' })
  contactName: string | null;

  @ApiProperty({ type: String, nullable: true, example: '38988663580' })
  phone: string | null;

  @ApiProperty({ type: String, nullable: true, example: 'contato@cliente.com.br' })
  email: string | null;

  @ApiProperty({ type: String, nullable: true, example: 'Paga todo dia 10' })
  notes: string | null;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  constructor(customer: Customer, now: Date = new Date()) {
    const { status, daysRemaining } = getLicenseStatus(customer, now);

    this.id = customer.id;
    this.name = customer.name;
    this.cnpj = formatCnpj(customer.cnpj);
    this.plan = customer.plan;
    this.licenseKey = customer.licenseKey;
    this.validUntil = toDateOnly(customer.validUntil);
    this.graceDays = customer.graceDays;
    this.status = status;
    this.daysRemaining = daysRemaining;
    this.active = customer.active;
    this.isTest = customer.isTest;
    this.contactName = customer.contactName;
    this.phone = customer.phone;
    this.email = customer.email;
    this.notes = customer.notes;
    this.createdAt = customer.createdAt;
    this.updatedAt = customer.updatedAt;
  }
}
