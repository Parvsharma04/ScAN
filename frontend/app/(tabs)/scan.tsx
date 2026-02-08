import { useState, useEffect, useRef, useMemo } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Dimensions,
    ActivityIndicator,
    Image,
    Animated,
} from 'react-native';
import { CameraView, useCameraPermissions, BarcodeScanningResult } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { randomUUID } from 'expo-crypto';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useThemeStore } from '@/stores/theme-store';
import { typography } from '@/theme/typography';
import { spacing, radius, shadows } from '@/theme/spacing';
import { usePantryStore } from '@/stores/pantry-store';
import { detectionService } from '@/services/detection-service';
import { DetectionResult } from '@/types/detection-result';
import { GroceryItem } from '@/types/grocery-item';
import { ThemeColors } from '@/theme/types';

const { width, height } = Dimensions.get('window');
const SCAN_BOX_SIZE = width * 0.75;

type ScanState = 'idle' | 'scanning' | 'processing' | 'success' | 'error';

export default function ScanScreen() {
    const [permission, requestPermission] = useCameraPermissions();
    const [scanState, setScanState] = useState<ScanState>('idle');
    const [flashOn, setFlashOn] = useState(false);
    const [detectionResult, setDetectionResult] = useState<DetectionResult | null>(null);
    const [lastScannedCode, setLastScannedCode] = useState<string | null>(null);
    const processingRef = useRef(false);
    const [showToast, setShowToast] = useState(false);
    const [toastMessage, setToastMessage] = useState('');
    const toastOpacity = useRef(new Animated.Value(0)).current;

    const { addItem } = usePantryStore();
    const { colors } = useThemeStore();
    const styles = useMemo(() => createStyles(colors), [colors]);

    // Handle barcode scan
    const handleBarcodeScanned = async (result: BarcodeScanningResult) => {
        if (processingRef.current) return;
        if (result.data === lastScannedCode) return;

        processingRef.current = true;
        setLastScannedCode(result.data);
        setScanState('processing');

        try {
            await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            const detection = await detectionService.identifyProductFromBarcode(result.data);
            setDetectionResult(detection);
            setScanState('success');
        } catch (error) {
            console.error('Barcode scan error:', error);
            setScanState('error');
            setTimeout(() => {
                setScanState('idle');
                processingRef.current = false;
            }, 2000);
        }
    };

    // Pick from gallery
    const pickFromGallery = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: 'images',
            allowsEditing: true,
            quality: 0.8,
            base64: true,
        });

        if (!result.canceled && result.assets[0].base64) {
            setScanState('processing');
            try {
                const detection = await detectionService.processImage(result.assets[0].base64);
                if (detection) {
                    setDetectionResult(detection);
                    setScanState('success');
                    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                } else {
                    // Silent fail - just reset to idle
                    setToastMessage('Could not identify product');
                    setShowToast(true);
                    Animated.sequence([
                        Animated.timing(toastOpacity, { toValue: 1, duration: 200, useNativeDriver: true }),
                        Animated.delay(2000),
                        Animated.timing(toastOpacity, { toValue: 0, duration: 300, useNativeDriver: true }),
                    ]).start(() => setShowToast(false));
                    setScanState('idle');
                }
            } catch (error) {
                setToastMessage('Failed to process image');
                setShowToast(true);
                Animated.sequence([
                    Animated.timing(toastOpacity, { toValue: 1, duration: 200, useNativeDriver: true }),
                    Animated.delay(2000),
                    Animated.timing(toastOpacity, { toValue: 0, duration: 300, useNativeDriver: true }),
                ]).start(() => setShowToast(false));
                setScanState('idle');
            }
        }
    };

    // Add detected item to pantry
    const handleAddToPantry = async (quantity: number = 1) => {
        if (!detectionResult) return;

        console.log('Detection result:', JSON.stringify(detectionResult, null, 2));
        console.log('Image URL:', detectionResult.product?.imageUrl);

        // Parse quantity from product data (e.g., "1 kg" -> quantity: 1, unit: "kg")
        let parsedQuantity = quantity;
        let parsedUnit = 'pcs';

        if (detectionResult.product?.quantity) {
            const qtyMatch = detectionResult.product.quantity.match(/(\d+(?:\.\d+)?)\s*(g|kg|ml|l|oz|lb|pcs)?/i);
            if (qtyMatch) {
                parsedQuantity = parseFloat(qtyMatch[1]);
                if (qtyMatch[2]) {
                    parsedUnit = qtyMatch[2].toLowerCase();
                }
            }
        }

        const newItem: GroceryItem = {
            id: randomUUID(),
            name: detectionResult.primaryPrediction,
            category: detectionResult.product?.category,
            quantity: parsedQuantity,
            unit: parsedUnit,
            freshness: 'fresh',
            addedDate: new Date(),
            imageUrl: detectionResult.product?.imageUrl,
            barcode: detectionResult.product?.barcode,
            confidence: detectionResult.confidence,
            isUsed: false,
        };

        console.log('New item:', newItem.name, newItem.quantity, newItem.unit, 'imageUrl:', newItem.imageUrl);

        try {
            await addItem(newItem, 'scan');
            await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            // Show success toast
            setToastMessage(`${newItem.name} added to pantry!`);
            setShowToast(true);
            Animated.sequence([
                Animated.timing(toastOpacity, { toValue: 1, duration: 200, useNativeDriver: true }),
                Animated.delay(2000),
                Animated.timing(toastOpacity, { toValue: 0, duration: 300, useNativeDriver: true }),
            ]).start(() => setShowToast(false));
            resetScan();
        } catch (error) {
            setToastMessage('Failed to add item. Saved locally.');
            setShowToast(true);
            Animated.sequence([
                Animated.timing(toastOpacity, { toValue: 1, duration: 200, useNativeDriver: true }),
                Animated.delay(2000),
                Animated.timing(toastOpacity, { toValue: 0, duration: 300, useNativeDriver: true }),
            ]).start(() => setShowToast(false));
            resetScan();
        }
    };

    // Reset scan state
    const resetScan = () => {
        setScanState('idle');
        setDetectionResult(null);
        setLastScannedCode(null);
        processingRef.current = false;
    };

    // Permission handling
    if (!permission) {
        return <View style={styles.container} />;
    }

    if (!permission.granted) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.permissionContainer}>
                    <Ionicons name="camera-outline" size={64} color={colors.textSecondary} />
                    <Text style={styles.permissionTitle}>Camera Access Needed</Text>
                    <Text style={styles.permissionText}>
                        ScAN needs camera access to scan barcodes and products.
                    </Text>
                    <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
                        <Text style={styles.permissionButtonText}>Grant Permission</Text>
                    </TouchableOpacity>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <View style={styles.container}>
            {/* Camera View */}
            <CameraView
                style={StyleSheet.absoluteFill}
                facing="back"
                enableTorch={flashOn}
                barcodeScannerSettings={{
                    barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128', 'code39', 'qr'],
                }}
                onBarcodeScanned={scanState === 'idle' ? handleBarcodeScanned : undefined}
            />

            {/* Overlay */}
            <View style={styles.overlay}>
                {/* Top Controls */}
                <SafeAreaView style={styles.topControls}>
                    <Text style={styles.title}>Scan Product</Text>
                    <Text style={styles.subtitle}>
                        {scanState === 'idle' && 'Point camera at barcode'}
                        {scanState === 'scanning' && 'Scanning...'}
                        {scanState === 'processing' && 'Processing...'}
                        {scanState === 'success' && 'Product found!'}
                        {scanState === 'error' && 'Scan failed, try again'}
                    </Text>
                </SafeAreaView>

                {/* Scan Box */}
                <View style={styles.scanBoxContainer}>
                    <View style={[styles.scanBox, scanState === 'success' && styles.scanBoxSuccess]}>
                        {/* Corner markers */}
                        <View style={[styles.corner, styles.cornerTL]} />
                        <View style={[styles.corner, styles.cornerTR]} />
                        <View style={[styles.corner, styles.cornerBL]} />
                        <View style={[styles.corner, styles.cornerBR]} />

                        {scanState === 'processing' && (
                            <ActivityIndicator size="large" color={colors.primary} />
                        )}
                    </View>
                </View>

                {/* Bottom Controls */}
                <View style={styles.bottomControls}>
                    {/* Detection Result */}
                    {scanState === 'success' && detectionResult && (
                        <View style={styles.resultContainer}>
                            <View style={styles.resultHeader}>
                                {detectionResult.product?.imageUrl && (
                                    <Image
                                        source={{ uri: detectionResult.product.imageUrl }}
                                        style={styles.productThumbnail}
                                        resizeMode="contain"
                                    />
                                )}
                                <View style={styles.resultTextContainer}>
                                    <Text style={styles.resultTitle} numberOfLines={2}>
                                        {detectionResult.primaryPrediction}
                                    </Text>
                                    {detectionResult.product?.brand && (
                                        <Text style={styles.resultBrand}>{detectionResult.product.brand}</Text>
                                    )}
                                </View>
                            </View>
                            <View style={styles.resultActions}>
                                <TouchableOpacity style={styles.addButton} onPress={() => handleAddToPantry(1)}>
                                    <Ionicons name="add" size={24} color="white" />
                                    <Text style={styles.addButtonText}>Add to Pantry</Text>
                                </TouchableOpacity>
                                <TouchableOpacity style={styles.cancelButton} onPress={resetScan}>
                                    <Text style={styles.cancelButtonText}>Scan Again</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    )}

                    {/* Control Buttons */}
                    {scanState === 'idle' && (
                        <View style={styles.controlButtons}>
                            <TouchableOpacity
                                style={styles.controlButton}
                                onPress={() => setFlashOn(!flashOn)}
                            >
                                <Ionicons
                                    name={flashOn ? 'flash' : 'flash-off'}
                                    size={24}
                                    color="white"
                                />
                            </TouchableOpacity>

                            <TouchableOpacity style={styles.controlButton} onPress={pickFromGallery}>
                                <Ionicons name="images-outline" size={24} color="white" />
                            </TouchableOpacity>
                        </View>
                    )}
                </View>
            </View>

            {/* Success Toast */}
            {showToast && (
                <Animated.View style={[styles.toastContainer, { opacity: toastOpacity }]}>
                    <Ionicons name="checkmark-circle" size={24} color="white" />
                    <Text style={styles.toastText}>{toastMessage}</Text>
                </Animated.View>
            )}
        </View>
    );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: 'black',
    },
    overlay: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'space-between',
    },
    topControls: {
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.lg,
        alignItems: 'center',
    },
    title: {
        ...typography.h2,
        color: 'white',
        textShadowColor: 'rgba(0,0,0,0.5)',
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 4,
    },
    subtitle: {
        ...typography.bodyMedium,
        color: 'rgba(255,255,255,0.8)',
        marginTop: spacing.xs,
    },
    scanBoxContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    scanBox: {
        width: SCAN_BOX_SIZE,
        height: SCAN_BOX_SIZE,
        justifyContent: 'center',
        alignItems: 'center',
    },
    scanBoxSuccess: {
        borderColor: colors.success,
    },
    corner: {
        position: 'absolute',
        width: 40,
        height: 40,
        borderColor: colors.primary,
        borderWidth: 4,
    },
    cornerTL: {
        top: 0,
        left: 0,
        borderRightWidth: 0,
        borderBottomWidth: 0,
        borderTopLeftRadius: 12,
    },
    cornerTR: {
        top: 0,
        right: 0,
        borderLeftWidth: 0,
        borderBottomWidth: 0,
        borderTopRightRadius: 12,
    },
    cornerBL: {
        bottom: 0,
        left: 0,
        borderRightWidth: 0,
        borderTopWidth: 0,
        borderBottomLeftRadius: 12,
    },
    cornerBR: {
        bottom: 0,
        right: 0,
        borderLeftWidth: 0,
        borderTopWidth: 0,
        borderBottomRightRadius: 12,
    },
    bottomControls: {
        paddingHorizontal: spacing.lg,
        paddingBottom: spacing.xxl,
    },
    controlButtons: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: spacing.xl,
    },
    controlButton: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    resultContainer: {
        backgroundColor: colors.surface,
        borderRadius: radius.xl,
        padding: spacing.lg,
    },
    resultHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: spacing.md,
    },
    productThumbnail: {
        width: 56,
        height: 56,
        borderRadius: radius.md,
        backgroundColor: colors.background,
        marginRight: spacing.md,
    },
    resultTextContainer: {
        flex: 1,
    },
    resultTitle: {
        ...typography.h3,
        marginBottom: 2,
        color: colors.textPrimary,
    },
    resultBrand: {
        ...typography.bodyMedium,
        color: colors.textSecondary,
    },
    toastContainer: {
        position: 'absolute',
        top: 100,
        left: spacing.lg,
        right: spacing.lg,
        backgroundColor: colors.success,
        borderRadius: radius.lg,
        padding: spacing.md,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.sm,
        ...shadows.md,
    },
    toastText: {
        ...typography.labelLarge,
        color: 'white',
    },
    resultConfidence: {
        ...typography.bodySmall,
        color: colors.textSecondary,
        marginBottom: spacing.lg,
    },
    resultActions: {
        width: '100%',
        gap: spacing.sm,
    },
    addButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.primary,
        borderRadius: radius.md,
        height: 52,
        gap: spacing.sm,
    },
    addButtonText: {
        ...typography.labelLarge,
        color: colors.textInverse,
    },
    cancelButton: {
        alignItems: 'center',
        justifyContent: 'center',
        height: 44,
    },
    cancelButtonText: {
        ...typography.labelMedium,
        color: colors.textSecondary,
    },
    permissionContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: spacing.xl,
        backgroundColor: colors.background,
    },
    permissionTitle: {
        ...typography.h3,
        marginTop: spacing.lg,
        marginBottom: spacing.sm,
        color: colors.textPrimary,
    },
    permissionText: {
        ...typography.bodyMedium,
        color: colors.textSecondary,
        textAlign: 'center',
        marginBottom: spacing.lg,
    },
    permissionButton: {
        backgroundColor: colors.primary,
        borderRadius: radius.md,
        paddingHorizontal: spacing.xl,
        height: 48,
        justifyContent: 'center',
    },
    permissionButtonText: {
        ...typography.labelLarge,
        color: colors.textInverse,
    },
});
