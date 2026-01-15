import { Injectable } from '@nestjs/common';
import axios from 'axios';
import { AppConfigService } from '../config/config.service';

// Gemini API response types
interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
}

/**
 * Product Name Service
 *
 * Uses LLM to intelligently extract and complete product names from
 * incomplete or messy product data returned by barcode APIs.
 *
 * This replaces the hardcoded ingredient mapping approach with a
 * dynamic, AI-powered solution.
 */
@Injectable()
export class ProductNameService {
  private readonly GEMINI_API_URL =
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';
  private readonly apiKey: string | undefined;

  constructor(private configService: AppConfigService) {
    this.apiKey = this.configService.geminiApiKey;
  }

  /**
   * Check if the service is configured (has API key)
   */
  isConfigured(): boolean {
    return !!this.apiKey;
  }

  /**
   * Extract a clean, complete product name from raw product data
   *
   * @param rawProductName - The raw product name from barcode API
   * @param brand - Optional brand name
   * @param categories - Optional categories string
   * @param quantity - Optional quantity string (e.g., "1kg")
   * @returns Clean, complete product name
   */
  async extractProductName(
    rawProductName: string,
    brand?: string,
    categories?: string,
    quantity?: string,
  ): Promise<string> {
    // If no API key, fall back to simple cleaning
    if (!this.apiKey) {
      return this.simpleClean(rawProductName, brand);
    }

    try {
      const prompt = this.buildPrompt(
        rawProductName,
        brand,
        categories,
        quantity,
      );

      const response = await axios.post<GeminiResponse>(
        `${this.GEMINI_API_URL}?key=${this.apiKey}`,
        {
          contents: [
            {
              parts: [{ text: prompt }],
            },
          ],
          generationConfig: {
            temperature: 0.1, // Low temperature for consistent output
            maxOutputTokens: 100,
          },
        },
        {
          headers: { 'Content-Type': 'application/json' },
          timeout: 5000, // Quick timeout since this is user-facing
        },
      );

      const content: string | undefined =
        response.data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

      if (content && content.length > 1 && content.length < 100) {
        // Clean up any quotes or extra formatting
        return content.replace(/^["']|["']$/g, '').trim();
      }

      // Fallback if LLM returns unexpected format
      return this.simpleClean(rawProductName, brand);
    } catch (error) {
      console.error('LLM product name extraction failed:', error);
      // Fallback to simple cleaning on error
      return this.simpleClean(rawProductName, brand);
    }
  }

  /**
   * Build the prompt for LLM
   */
  private buildPrompt(
    rawProductName: string,
    brand?: string,
    categories?: string,
    quantity?: string,
  ): string {
    let context = `Raw product name: "${rawProductName}"`;
    if (brand) context += `\nBrand: "${brand}"`;
    if (categories) context += `\nCategories: "${categories}"`;
    if (quantity) context += `\nQuantity: "${quantity}"`;

    return `You are a product name extractor. Given the following product data from a barcode scan, extract a clean, complete, human-readable product name.

${context}

Rules:
1. Include the brand name if it's a well-known brand
2. Include the product type (e.g., "Peanut Butter", not just "Butter")
3. Do NOT include quantity/weight (that's handled separately)
4. Do NOT include packaging info (bottle, jar, pack, etc.)
5. Keep it concise (2-5 words typically)
6. Use proper capitalization (Title Case)

Respond with ONLY the clean product name, nothing else. No quotes, no explanation.

Example inputs and outputs:
- "PINTOLA All Natural Peanut Butter" → Pintola Peanut Butter
- "amul butter 500g pack" → Amul Butter
- "Maggi 2-Minute Noodles Masala" → Maggi Masala Noodles
- "tata salt iodized" → Tata Iodized Salt

Your response:`;
  }

  /**
   * Simple fallback cleaning without LLM
   */
  private simpleClean(rawProductName: string, brand?: string): string {
    let name = rawProductName
      .replace(/\d+\s*(g|kg|ml|l|oz|lb|pcs?|pieces?)\b/gi, '') // Remove quantities
      .replace(
        /\b(pack|packet|box|bottle|jar|pouch|sachet|container|tub|bag)\b/gi,
        '',
      ) // Remove packaging
      .replace(/\s+/g, ' ') // Normalize whitespace
      .trim();

    // Title case
    name = name
      .split(' ')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');

    // If name is very short and we have a brand, prepend it
    if (name.length < 3 && brand) {
      name = `${brand} ${name}`.trim();
    }

    return name || rawProductName;
  }
}
