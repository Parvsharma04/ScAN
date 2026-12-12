import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { User } from '../auth/decorators/user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ScanBarcodeDto, ScanResponse } from './dtos/scan.dto';
import { ScanService } from './scan.service';

@Controller('scan')
@UseGuards(JwtAuthGuard)
export class ScanController {
  constructor(private readonly scan: ScanService) {}

  /** Always answers 200; `found: false` plus a message when the product is unknown. */
  @Post('barcode')
  @HttpCode(200)
  scanBarcode(
    @User('id') userId: string,
    @Body() dto: ScanBarcodeDto,
  ): Promise<ScanResponse> {
    return this.scan.scanBarcode(userId, dto.barcode);
  }
}
