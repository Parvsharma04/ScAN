import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';

type PrismaClient = any;

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  private prisma: any;

  constructor() {
    // Lazy load prisma client to avoid initialization issues
    const { PrismaClient: Client } = require('@prisma/client');
    this.prisma = new Client();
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
