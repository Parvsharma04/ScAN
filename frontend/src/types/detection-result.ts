export interface Alternative {
    label: string;
    confidence: number;
}

export interface ProductInfo {
    name: string;
    brand?: string;
    category?: string;
    imageUrl?: string;
    quantity?: string;
    barcode?: string;
    source: string;
}

export interface DetectionResult {
    primaryPrediction: string;
    confidence: number;
    alternatives: Alternative[];
    detectionType?: 'barcode' | 'text' | 'image';
    rawData?: string;
    product?: ProductInfo;
}

// Confidence level helpers
export function isHighConfidence(result: DetectionResult): boolean {
    return result.confidence >= 0.85;
}

export function isMediumConfidence(result: DetectionResult): boolean {
    return result.confidence >= 0.60 && result.confidence < 0.85;
}

export function isLowConfidence(result: DetectionResult): boolean {
    return result.confidence < 0.60;
}

export function getConfidenceLabel(result: DetectionResult): string {
    if (isHighConfidence(result)) return 'High';
    if (isMediumConfidence(result)) return 'Medium';
    return 'Low';
}

// Confidence color (for UI display)
export function getConfidenceColor(result: DetectionResult): string {
    if (isHighConfidence(result)) return '#22C55E'; // success green
    if (isMediumConfidence(result)) return '#FBBF24'; // warning yellow
    return '#EF4444'; // error red
}
