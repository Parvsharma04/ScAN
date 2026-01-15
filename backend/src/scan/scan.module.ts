import { Module } from '@nestjs/common';
import { AppConfigModule } from '../config/config.module';
import { DatabaseModule } from '../database/database.module';
import { BarcodeService } from './barcode.service';
import { ImageService } from './image.service';
import { IngredientNormalizerService } from './ingredient-normalizer.service';
import { ProductCacheService } from './product-cache.service';
import { ProductNameService } from './product-name.service';
import { ScanController } from './scan.controller';
import { ScanService } from './scan.service';

@Module({
  imports: [DatabaseModule, AppConfigModule],
  controllers: [ScanController],
  providers: [
    ScanService,
    BarcodeService,
    ImageService,
    IngredientNormalizerService,
    ProductCacheService,
    ProductNameService,
  ],
  exports: [ScanService],
})
export class ScanModule {}
