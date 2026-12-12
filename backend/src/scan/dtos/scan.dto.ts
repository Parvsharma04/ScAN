import { Matches } from 'class-validator';

export class ScanBarcodeDto {
  /** EAN-8, UPC-A, EAN-13 or GTIN-14: 8 to 14 digits. */
  @Matches(/^\d{8,14}$/, { message: 'That barcode should be 8 to 14 digits.' })
  barcode: string;
}

export interface ScanResponse {
  found: boolean;
  /** Pre-filled values for the "confirm" sheet. The user can change all of them. */
  suggestion: { name: string; quantity: number; unit: string } | null;
  product: {
    name: string;
    brand: string | null;
    imageUrl: string | null;
  } | null;
  /** Plain-language explanation when nothing was found. */
  message?: string;
}
