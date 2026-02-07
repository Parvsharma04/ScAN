import { CameraView } from 'expo-camera';
import { DetectionResult, Alternative } from '../types/detection-result';
import { apiService } from './api-service';

// Common grocery brand patterns for OCR extraction
const GROCERY_BRANDS = [
    'pintola', 'amul', 'mother dairy', 'nestle', 'britannia', 'parle',
    'haldiram', 'mtr', 'catch', 'everest', 'mdh', 'patanjali', 'dabur',
    'fortune', 'saffola', 'aashirvaad', 'pillsbury', 'maggi', 'knorr',
    'kissan', 'heinz', 'del monte', 'tropicana', 'real', 'paper boat',
];

const GROCERY_KEYWORDS = [
    'peanut butter', 'butter', 'milk', 'cheese', 'paneer', 'curd', 'ghee',
    'rice', 'wheat', 'flour', 'atta', 'dal', 'sugar', 'salt', 'oil',
    'tomato', 'potato', 'onion', 'masala', 'spice', 'sauce', 'jam',
    'bread', 'biscuit', 'chips', 'juice', 'tea', 'coffee',
];

export class DetectionService {
    // Clean product name from OCR text
    private cleanProductName(input: string): string {
        return input
            .replace(/[^\w\s-]/g, ' ')  // Remove special chars
            .replace(/\s+/g, ' ')       // Normalize whitespace
            .replace(/\b(g|gm|gms|kg|ml|l|ltr)\b/gi, '')  // Remove units
            .replace(/\b\d+\b/g, '')    // Remove numbers
            .trim()
            .replace(/\s+/g, ' ')       // Clean up again
            .split(' ')
            .slice(0, 4)                // Max 4 words
            .join(' ');
    }

    // Extract product name from OCR text
    extractProductFromText(text: string): DetectionResult | null {
        const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 2);
        if (lines.length === 0) return null;

        const textLower = text.toLowerCase();

        // Check for known brands
        for (const brand of GROCERY_BRANDS) {
            if (textLower.includes(brand)) {
                // Find the line containing the brand
                const brandLine = lines.find(l => l.toLowerCase().includes(brand));
                if (brandLine) {
                    const cleaned = this.cleanProductName(brandLine);
                    if (cleaned.length > 2) {
                        return {
                            primaryPrediction: cleaned,
                            confidence: 0.85,
                            alternatives: this.generateAlternatives(lines, cleaned),
                            detectionType: 'text',
                            rawData: text,
                        };
                    }
                }
            }
        }

        // Check for grocery keywords
        for (const keyword of GROCERY_KEYWORDS) {
            if (textLower.includes(keyword)) {
                const keywordLine = lines.find(l => l.toLowerCase().includes(keyword));
                if (keywordLine) {
                    const cleaned = this.cleanProductName(keywordLine);
                    if (cleaned.length > 2) {
                        return {
                            primaryPrediction: cleaned,
                            confidence: 0.75,
                            alternatives: this.generateAlternatives(lines, cleaned),
                            detectionType: 'text',
                            rawData: text,
                        };
                    }
                }
            }
        }

        // Fallback: use longest line that looks like a product
        const productLine = lines
            .filter(l => l.length > 3 && l.length < 50)
            .sort((a, b) => b.length - a.length)[0];

        if (productLine) {
            const cleaned = this.cleanProductName(productLine);
            if (cleaned.length > 2) {
                return {
                    primaryPrediction: cleaned,
                    confidence: 0.5,
                    alternatives: this.generateAlternatives(lines, cleaned),
                    detectionType: 'text',
                    rawData: text,
                };
            }
        }

        return null;
    }

    // Generate alternative suggestions from OCR lines
    private generateAlternatives(lines: string[], primary: string): Alternative[] {
        const alternatives: Alternative[] = [];
        const primaryLower = primary.toLowerCase();

        for (const line of lines) {
            const cleaned = this.cleanProductName(line);
            if (
                cleaned.length > 2 &&
                cleaned.toLowerCase() !== primaryLower &&
                alternatives.length < 3
            ) {
                alternatives.push({
                    label: cleaned,
                    confidence: 0.4 + Math.random() * 0.2,
                });
            }
        }

        return alternatives;
    }

    // Look up product from barcode via API
    async identifyProductFromBarcode(barcode: string): Promise<DetectionResult> {
        try {
            const result = await apiService.scanBarcode(barcode);
            const product = result.product as {
                name: string;
                brand?: string;
                category?: string;
                imageUrl?: string;
                quantity?: string;
                source: string;
            } | undefined;

            return {
                primaryPrediction: (result.productName as string) || product?.name || 'Unknown Product',
                confidence: (result.confidence as number) || 0.9,
                alternatives: [],
                detectionType: 'barcode',
                rawData: barcode,
                product: product ? {
                    name: product.name,
                    brand: product.brand,
                    category: product.category,
                    imageUrl: product.imageUrl,
                    quantity: product.quantity,
                    barcode: barcode,
                    source: product.source,
                } : undefined,
            };
        } catch {
            // Fallback for unknown barcodes
            return {
                primaryPrediction: 'Scanned Product',
                confidence: 0.6,
                alternatives: [],
                detectionType: 'barcode',
                rawData: barcode,
            };
        }
    }

    // Process image through backend OCR API
    async processImage(imageBase64: string): Promise<DetectionResult | null> {
        try {
            const result = await apiService.scanImage(imageBase64);
            if (result.productName) {
                return {
                    primaryPrediction: result.productName as string,
                    confidence: (result.confidence as number) || 0.8,
                    alternatives: ((result.alternatives as Array<{ label: string; confidence: number }>) || []).map(a => ({
                        label: a.label,
                        confidence: a.confidence,
                    })),
                    detectionType: 'image',
                    rawData: undefined,
                };
            }
            return null;
        } catch {
            return null;
        }
    }
}

// Singleton instance
export const detectionService = new DetectionService();
