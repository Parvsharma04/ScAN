import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaLibSql } from '@prisma/adapter-libsql';

type PrismaClient = any;

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  private prisma: any;

  constructor() {
    // Create adapter with libsql config
    const adapter = new PrismaLibSql({
      url: 'file:./dev.db',
    });
    
    // Initialize Prisma Client with adapter
    const { PrismaClient: Client } = require('@prisma/client');
    this.prisma = new Client({ adapter });
  }

  async onModuleInit() {
    await this.prisma.$connect();
  }

  async onModuleDestroy() {
    await this.prisma.$disconnect();
  }

  // Expose prisma client properties
  get user() {
    return this.prisma.user;
  }

  get pantryItem() {
    return this.prisma.pantryItem;
  }

  get pantryLog() {
    return this.prisma.pantryLog;
  }

  get scanLog() {
    return this.prisma.scanLog;
  }

  get recipeCache() {
    return this.prisma.recipeCache;
  }

  get recipeRequest() {
    return this.prisma.recipeRequest;
  }

  get ingredientMaster() {
    return this.prisma.ingredientMaster;
  }

  // Also expose the raw prisma client for other operations
  getPrisma() {
    return this.prisma;
  }
}
