import { ApiProperty } from '@nestjs/swagger';
import { System, SystemImage, SystemPlan } from '../../../../generated/prisma/client.js';
import { SystemFeatureDto } from './system-feature.dto.js';
import { SystemImageResponseDto } from './system-image.dto.js';

export class PublicProductDto {
  @ApiProperty()
  code: string;

  @ApiProperty()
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

  @ApiProperty({ type: String, nullable: true })
  logoUrl: string | null;

  @ApiProperty({ type: Number, nullable: true, example: 150 })
  startingPrice: number | null;

  @ApiProperty({ type: [SystemImageResponseDto] })
  images: SystemImageResponseDto[];

  constructor(system: System & { images: SystemImage[]; plans: Pick<SystemPlan, 'price'>[] }) {
    this.code = system.code;
    this.name = system.name;
    this.tagline = system.tagline;
    this.summary = system.summary;
    this.description = system.description;
    this.ctaUrl = system.ctaUrl;
    this.logoUrl = system.logoFile ? `/api/public/images/${system.logoFile}` : null;
    this.startingPrice = system.plans.length ? Number(system.plans[0].price) : null;
    this.features = (system.features ?? []) as unknown as SystemFeatureDto[];
    this.images = system.images.map((image) => new SystemImageResponseDto(image));
  }
}