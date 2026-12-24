import { ApiProperty } from '@nestjs/swagger';
import { formatCnpj } from '../../../common/utils/cnpj.js';
import { CustomerLicenseResponseDto } from './customer-license-response.dto.js';
import { Customer } from '../../../../generated/prisma/client.js';
import { LicenseWithRelations } from '../license-pricing.js';

export class CustomerResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'Academia Blue' })
  name: string;

  @ApiProperty({ description: 'CNPJ formatado', example: '12.345.678/0001-99' })
  cnpj: string;

  @ApiProperty({ type: [CustomerLicenseResponseDto] })
  licenses: CustomerLicenseResponseDto[];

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

  constructor(customer: Customer & { licenses: LicenseWithRelations[] }, now: Date = new Date()) {
    this.id = customer.id;
    this.name = customer.name;
    this.cnpj = formatCnpj(customer.cnpj);
    this.licenses = customer.licenses.map((license) => new CustomerLicenseResponseDto(license, now));
    this.contactName = customer.contactName;
    this.phone = customer.phone;
    this.email = customer.email;
    this.notes = customer.notes;
    this.createdAt = customer.createdAt;
    this.updatedAt = customer.updatedAt;
  }
}
