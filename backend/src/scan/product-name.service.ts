import { Injectable, Logger } from '@nestjs/common';
import { LlmService } from '../llm/llm.service';

/**
 * Barcode databases often return messy names ("PINTOLA ALL NATURAL 1KG").
 * When an LLM is configured we ask it for a clean name; otherwise we tidy it with rules.
 */
@Injectable()
export class ProductNameService {
  private readonly logger = new Logger('ProductName');

  constructor(private readonly llm: LlmService) {}

  async cleanName(
    raw: string,
    brand?: string | null,
    categories?: string | null,
  ): Promise<string> {
    if (!this.llm.isConfigured()) return this.simpleClean(raw);
    try {
      const text = await this.llm.complete({
        system:
          'You turn messy grocery product data into a short, clean product name. Reply with the name only.',
        prompt: [
          `Product: "${raw}"`,
          brand ? `Brand: "${brand}"` : '',
          categories ? `Categories: "${categories.slice(0, 200)}"` : '',
          'Rules: include the brand and product type, no weight or packaging, Title Case, 2-5 words.',
        ]
          .filter(Boolean)
          .join('\n'),
        temperature: 0.1,
        maxTokens: 30,
        timeoutMs: 5_000,
      });
      const name = text
        .split('\n')[0]
        .replace(/^["']|["']$/g, '')
        .trim();
      return name.length > 1 && name.length < 80 ? name : this.simpleClean(raw);
    } catch (error) {
      this.logger.warn(
        `Falling back to simple cleaning: ${(error as Error).message}`,
      );
      return this.simpleClean(raw);
    }
  }

  private simpleClean(raw: string): string {
    return raw
      .replace(/\d+(\.\d+)?\s*(g|kg|ml|l|oz|lb|pcs?)\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase()
      .replace(/(^|\s)\S/g, (c) => c.toUpperCase());
  }
}
