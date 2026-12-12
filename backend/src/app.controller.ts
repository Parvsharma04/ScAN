import { Controller, Get } from '@nestjs/common';
import { PrismaService } from './database/prisma.service';

@Controller()
export class AppController {
  constructor(private readonly prisma: PrismaService) {}

  /** Health check used by Docker, uptime monitors and the app's "can I reach the server?" test. */
  @Get('health')
  async health(): Promise<{ status: 'ok'; database: 'ok' | 'down' }> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return { status: 'ok', database: 'ok' };
    } catch {
      return { status: 'ok', database: 'down' };
    }
  }
}
