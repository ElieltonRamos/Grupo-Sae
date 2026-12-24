import { ApiProperty } from '@nestjs/swagger';
import { System, SystemImage } from '../../../../generated/prisma/client.js';
import { SystemFeatureDto } from './system-feature.dto.js';
import { SystemImageResponseDto } from './system-image.dto.js';
import { SystemInstallStepDto } from './system-install-step.dto.js';
import { SystemModuleDto } from './system-module.dto.js';

export class SystemResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'blue-erp' })
  code: string;

  @ApiProperty({ example: 'Blue ERP' })
  name: string;

  @ApiProperty({ type: String, nullable: true })
  tagline: string | null;

  @ApiProperty({ type: String, nullable: true })
  summary: string | null;

  @ApiProperty({ type: String, nullable: true })
  description: string | null;

  @ApiProperty({ type: String, nullable: true })
  ctaUrl: string | null;

  @ApiProperty({ type: [SystemFeatureDto] })
  features: SystemFeatureDto[];

  @ApiProperty({ type: [SystemInstallStepDto] })
  installSteps: SystemInstallStepDto[];

  @ApiProperty({ type: [SystemModuleDto] })
  moduleCatalog: SystemModuleDto[];

  @ApiProperty({ example: true })
  published: boolean;

  @ApiProperty({ example: 0 })
  sortOrder: number;

  @ApiProperty({ example: true })
  active: boolean;

  @ApiProperty({ type: String, nullable: true })
  logoUrl: string | null;

  @ApiProperty({ type: [SystemImageResponseDto] })
  images: SystemImageResponseDto[];

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  constructor(system: System & { images: SystemImage[] }) {
    this.id = system.id;
    this.code = system.code;
    this.name = system.name;
    this.tagline = system.tagline;
    this.summary = system.summary;
    this.description = system.description;
    this.ctaUrl = system.ctaUrl;
    this.features = (system.features ?? []) as unknown as SystemFeatureDto[];
    this.installSteps = (system.installSteps ?? []) as unknown as SystemInstallStepDto[];
    this.moduleCatalog = (system.moduleCatalog ?? []) as unknown as SystemModuleDto[];
    this.published = system.published;
    this.sortOrder = system.sortOrder;
    this.active = system.active;
    this.logoUrl = system.logoFile ? `/api/public/images/${system.logoFile}` : null;
    this.images = system.images.map((image) => new SystemImageResponseDto(image));
    this.createdAt = system.createdAt;
    this.updatedAt = system.updatedAt;
  }
}