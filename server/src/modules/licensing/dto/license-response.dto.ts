import { ApiProperty } from '@nestjs/swagger';

export class LicenseResponseDto {
  @ApiProperty({ description: 'JWT RS256 com os claims da licença', example: 'eyJhbGciOiJSUzI1NiIs...' })
  licenseToken: string;

  constructor(licenseToken: string) {
    this.licenseToken = licenseToken;
  }
}
