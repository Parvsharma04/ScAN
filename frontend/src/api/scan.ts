import { request } from './client';
import type { ScanResult } from './types';

export const scanApi = {
  barcode: (barcode: string) =>
    request<ScanResult>('/scan/barcode', { method: 'POST', body: { barcode }, timeoutMs: 15_000 }),
};
