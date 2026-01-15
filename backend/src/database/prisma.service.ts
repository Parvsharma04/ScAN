import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {

  constructor() {
    const pool = new Pool({ 
      connectionString: process.env.DATABASE_URL,
      ssl: true 
    });
    const adapter = new PrismaPg(pool);
    super({ adapter });
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }

  // Expose prisma client properties for backward compatibility if needed, 
  // though extending PrismaClient makes 'this.user' etc available directly on 'this'.
  // We can keep the getters if the rest of the app relies on specific property access 
  // or just use 'this' in the service consumers if they inject PrismaService.
  // The previous implementation had explicit getters. Since we extend PrismaClient, 
  // 'this.user' is available. 
  // However, to ensure 100% compatibility with previous usage 'this.prisma.user', 
  // we might need to check how it's used.
  // The previous code had `this.prisma` property.
  // If usage is `prismaService.user`, `this.user` works.
  // If usage is `prismaService.prisma.user`, we'd need a `prisma` property.
  // Looking at getters: `get user() { return this.prisma.user; }` maps `service.user` to `inner.user`.
  // By extending, `service.user` exists directly.
  // So simply extending is enough for `service.user`.

  // The previous service also had `getPrisma()`.
  getPrisma() {
    return this;
  }
}
