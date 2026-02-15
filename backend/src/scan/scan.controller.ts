import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import {
  AddToPantryDto,
  ScanBarcodeDto,
  ScanImageDto,
  ScanResponseDto,
} from './dtos/scan.dto';
import { ScanService } from './scan.service';

import { User } from '../auth/decorators/user.decorator';

@Controller('scan')
@UseGuards(JwtAuthGuard)
export class ScanController {
  constructor(private scanService: ScanService) { }

  /**
   * POST /scan/barcode
   * Scan a product by barcode
   */
  @Post('barcode')
  async scanBarcode(
    @User('id') userId: string,
    @Body() dto: ScanBarcodeDto,
  ): Promise<ScanResponseDto> {
    if (!dto.barcode) {
      throw new BadRequestException('Barcode is required');
    }

    return this.scanService.scanBarcode(userId, dto);
  }

  /**
   * POST /scan/image
   * Scan a product by image (labels/text detection)
   */
  @Post('image')
  async scanImage(
    @User('id') userId: string,
    @Body() dto: ScanImageDto,
  ): Promise<ScanResponseDto> {
    if (!dto.imageBase64) {
      throw new BadRequestException('Image is required');
    }

    return this.scanService.scanImage(userId, dto);
  }

  /**
   * POST /pantry/items
   * Add item to pantry (from scan or manual)
   */
  @Post('/pantry/add')
  async addToPantry(@User('id') userId: string, @Body() dto: AddToPantryDto) {
    return this.scanService.addToPantry(userId, dto);
  }

  /**
   * GET /pantry/items
   * Get all pantry items for user
   */
  @Get('pantry')
  async getPantry(@User('id') userId: string) {
    return this.scanService.getPantry(userId);
  }

  /**
   * PATCH /pantry/items/:id
   * Update pantry item quantity
   */
  @Patch('pantry/:id')
  async updatePantryItem(
    @User('id') userId: string,
    @Param('id') itemId: string,
    @Body() body: { quantityChange: number; action: 'consume' | 'adjust' | 'expire' },
  ) {
    if (body.quantityChange === undefined) {
      throw new BadRequestException('quantityChange is required');
    }
    if (!body.action) {
      throw new BadRequestException('action is required');
    }

    return this.scanService.updatePantryItem(
      userId,
      itemId,
      body.quantityChange,
      body.action,
    );
  }

  /**
   * DELETE /pantry/items/:id
   * Remove item from pantry
   */
  @Delete('pantry/:id')
  async removePantryItem(@User('id') userId: string, @Param('id') itemId: string) {
    return this.scanService.removePantryItem(userId, itemId);
  }
}
