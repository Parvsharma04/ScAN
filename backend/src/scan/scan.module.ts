import { Module } from '@nestjs/common';
import { ProductCacheService } from './product-cache.service';
import { ProductNameService } from './product-name.service';
import { ScanController } from './scan.controller';
import { ScanService } from './scan.service';

@Module({
  controllers: [ScanController],
  providers: [ScanService, ProductCacheService, ProductNameService],
})
export class ScanModule {}
