class DetectionResult {
  final String primaryPrediction;
  final double confidence;
  final List<Alternative> alternatives;
  final String? detectionType; // 'barcode', 'text', 'image'
  final String? rawData;

  DetectionResult({
    required this.primaryPrediction,
    required this.confidence,
    this.alternatives = const [],
    this.detectionType,
    this.rawData,
  });

  bool get isHighConfidence => confidence >= 0.85;
  bool get isMediumConfidence => confidence >= 0.60 && confidence < 0.85;
  bool get isLowConfidence => confidence < 0.60;

  String get confidenceLabel {
    if (isHighConfidence) return 'High';
    if (isMediumConfidence) return 'Medium';
    return 'Low';
  }
}

class Alternative {
  final String label;
  final double confidence;

  Alternative({
    required this.label,
    required this.confidence,
  });
}
