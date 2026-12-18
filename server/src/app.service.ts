import { Injectable } from '@nestjs/common';
import { PrismaService } from './common/database/prisma.service.js';
import { version } from '../package.json';

@Injectable()
export class AppService {
  constructor(private readonly prisma: PrismaService) {}

  async getStatus() {
    let database = false;

    try {
      await this.prisma.client.$queryRaw`SELECT 1`;
      database = true;
    } catch {
      // Detalhe do erro não é exposto na página pública
    }

    const seconds = Math.floor(process.uptime());
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);

    return { database, version, uptime: `${hours}h ${minutes}min` };
  }
}
