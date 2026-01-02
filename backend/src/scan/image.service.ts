import * as vision from '@google-cloud/vision';
import { Injectable } from '@nestjs/common';
import { AppConfigService } from '../config/config.service';
import { IngredientNormalizerService } from './ingredient-normalizer.service';

@Injectable()
export class ImageService {
  private client: vision.ImageAnnotatorClient | null;

  constructor(
    private normalizer: IngredientNormalizerService,
    private configService: AppConfigService,
  ) {
    // Initialize Google Cloud Vision client
    // In production, ensure GOOGLE_APPLICATION_CREDENTIALS env var is set
    // or provide credentials through config
    try {
      this.client = new vision.ImageAnnotatorClient();
    } catch (error) {
      console.warn('Vision API client initialization failed:', error);
      this.client = null;
    }
  }

  /**
   * Scan image to detect grocery labels/text
   * Accepts base64 encoded image
   */
  async scanImage(imageBase64: string): Promise<{
    success: boolean;
    ingredient?: {
      name: string;
      quantity: number;
      unit: string;
      confidence: number;
    };
    raw_detection?: {
      text: string;
      confidence: number;
    };
    error?: string;
  }> {
    try {
      if (!this.client) {
        return {
          success: false,
          error: 'Vision API not configured',
        };
      }

      // Validate base64 input
      if (!imageBase64 || imageBase64.length < 100) {
        return {
          success: false,
          error: 'Invalid or empty image',
        };
      }

      // Prepare the request
      const request = {
        image: {
          content: Buffer.from(imageBase64, 'base64'),
        },
        features: [
          {
            type: 'TEXT_DETECTION' as const, // Extract text from image
          },
          {
            type: 'LABEL_DETECTION' as const, // Detect objects/labels
          },
        ],
      };

      // Call Vision API
      const [result] = await this.client.annotateImage(request);

      // Extract text (prioritize full text detection)
      let detectedText = '';
      if (result.textAnnotations && result.textAnnotations.length > 0) {
        // First annotation is the full text
        detectedText = result.textAnnotations[0].description || '';
      }

      // If no text detected, try labels
      let confidence = 0;
      if (!detectedText && result.labelAnnotations && result.labelAnnotations.length > 0) {
        const topLabel = result.labelAnnotations[0];
        detectedText = topLabel.description || '';
        confidence = topLabel.score || 0.5;
      }

      if (!detectedText) {
        return {
          success: false,
          error: 'No text or labels detected in image',
        };
      }

      // Parse the detected text
      const normalized = this.normalizer.parseProductString(detectedText);

      if (!this.normalizer.isValidIngredient(normalized.name)) {
        return {
          success: false,
          error: 'Unable to extract valid ingredient from image',
        };
      }

      return {
        success: true,
        ingredient: {
          name: normalized.name,
          quantity: normalized.quantity,
          unit: normalized.unit,
          confidence: Math.max(confidence, 0.7), // Moderate confidence for image scans
        },
        raw_detection: {
          text: detectedText.substring(0, 200), // First 200 chars
          confidence,
        },
      };
    } catch (error) {
      console.error('Image scan error:', error);

      // Check for specific Vision API errors
      if (error.message && error.message.includes('PERMISSION_DENIED')) {
        return {
          success: false,
          error: 'Vision API credentials invalid',
        };
      }

      return {
        success: false,
        error: 'Failed to scan image',
      };
    }
  }

  /**
   * Lightweight fallback: Extract text from image without Vision API
   * Uses simple pattern matching (MVP fallback)
   */
  async scanImageFallback(imageBase64: string): Promise<{
    success: boolean;
    ingredient?: {
      name: string;
      quantity: number;
      unit: string;
      confidence: number;
    };
    error?: string;
  }> {
    try {
      // For MVP, this is a placeholder
      // In production, you could use Tesseract.js for client-side OCR
      return {
        success: false,
        error: 'Fallback OCR not yet implemented - please ensure Vision API is configured',
      };
    } catch (error) {
      return {
        success: false,
        error: 'Failed to scan image (fallback)',
      };
    }
  }
}
