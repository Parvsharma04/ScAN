import { useRef, useState } from 'react';
import { Linking, Platform, StyleSheet, View } from 'react-native';
import { BarcodeScanningResult, CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { errorMessage } from '@/api/client';
import { pantryApi, useAddPantryItem } from '@/api/pantry';
import { scanApi } from '@/api/scan';
import type { NewPantryItem } from '@/api/types';
import {
  AppText,
  Button,
  emptyItem,
  IconButton,
  ItemForm,
  ItemFormValues,
  LoadingState,
  Sheet,
  toApiItem,
  validateItem,
} from '@/components';
import { showToast, useToastOffset } from '@/stores/toast';
import { radius, spacing, useTheme } from '@/theme';

/** Barcode details kept from a scan so the saved item remembers its product. */
type ScanExtras = Pick<NewPantryItem, 'barcode' | 'brand' | 'imageUrl'>;

const SAME_CODE_PAUSE_MS = 3_000;

/**
 * Add food: the camera scans barcodes continuously. Each scan opens a small sheet
 * to confirm name, quantity and expiry. "Type it instead" is always available.
 */
export default function AddScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [bottomHeight, setBottomHeight] = useState(0);
  useToastOffset(insets.bottom + bottomHeight);
  const { colors } = useTheme();
  const [permission, requestPermission] = useCameraPermissions();
  const addItem = useAddPantryItem();

  const [sheetOpen, setSheetOpen] = useState(Platform.OS === 'web');
  const [values, setValues] = useState<ItemFormValues>(emptyItem);
  const [extras, setExtras] = useState<ScanExtras>({});
  const [sheetTitle, setSheetTitle] = useState('Add food');
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [looking, setLooking] = useState(false);
  const [addedCount, setAddedCount] = useState(0);
  const lastScan = useRef({ code: '', at: 0 });

  const openManual = (): void => {
    setValues(emptyItem);
    setExtras({});
    setSheetTitle('Add food');
    setNote(null);
    setError(null);
    setSheetOpen(true);
  };

  const onScanned = async ({ data }: BarcodeScanningResult): Promise<void> => {
    const now = Date.now();
    if (data === lastScan.current.code && now - lastScan.current.at < SAME_CODE_PAUSE_MS) return;
    lastScan.current = { code: data, at: now };
    if (!/^\d{8,14}$/.test(data)) return;

    setLooking(true);
    if (Platform.OS !== 'web') void Haptics.selectionAsync();
    try {
      const result = await scanApi.barcode(data);
      if (result.found && result.suggestion) {
        setValues({ ...emptyItem, ...result.suggestion, quantity: String(result.suggestion.quantity) });
        setExtras({
          barcode: data,
          brand: result.product?.brand ?? undefined,
          imageUrl: result.product?.imageUrl ?? undefined,
        });
        setSheetTitle(result.product?.name ?? 'Add food');
        setNote(null);
      } else {
        setValues(emptyItem);
        setExtras({ barcode: data });
        setSheetTitle('Add food');
        setNote(result.message ?? "We don't know this barcode yet. Type the name instead.");
      }
    } catch (e) {
      setValues(emptyItem);
      setExtras({});
      setSheetTitle('Add food');
      setNote(errorMessage(e));
    } finally {
      setError(null);
      setLooking(false);
      setSheetOpen(true);
    }
  };

  const save = (): void => {
    const problem = validateItem(values);
    if (problem) return setError(problem);
    const body: NewPantryItem = { ...toApiItem(values), ...extras, source: extras.barcode ? 'scan' : 'manual' };
    addItem.mutate(body, {
      onSuccess: (saved) => {
        setSheetOpen(false);
        setAddedCount((n) => n + 1);
        showToast(`Added ${saved.name}`, {
          label: 'Undo',
          onPress: () => void pantryApi.remove(saved.id).then(() => setAddedCount((n) => Math.max(0, n - 1))),
        });
      },
      onError: (e) => setError(errorMessage(e)),
    });
  };

  const close = (): void => (router.canGoBack() ? router.back() : router.replace('/pantry'));

  let camera;
  if (Platform.OS === 'web') {
    camera = (
      <View style={styles.message}>
        <AppText style={styles.center}>Scanning works in the phone app. Type your items here instead.</AppText>
      </View>
    );
  } else if (!permission) {
    camera = <LoadingState />;
  } else if (!permission.granted) {
    camera = (
      <View style={styles.message}>
        <AppText weight="medium" style={styles.center}>
          Scan barcodes to add food in seconds
        </AppText>
        <AppText variant="secondary" style={styles.center}>
          {permission.canAskAgain
            ? 'ScAN needs your camera to read barcodes. Photos are never saved.'
            : 'Camera access is off for ScAN. Turn it on in Settings, or type items instead.'}
        </AppText>
        <Button
          label={permission.canAskAgain ? 'Allow camera' : 'Open Settings'}
          variant="secondary"
          onPress={() => void (permission.canAskAgain ? requestPermission() : Linking.openSettings())}
        />
      </View>
    );
  } else {
    camera = (
      <View style={styles.cameraBox}>
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }}
          onBarcodeScanned={sheetOpen || looking ? undefined : (r) => void onScanned(r)}
        />
        <View style={[styles.frame, { borderColor: colors.onPrimary }]} pointerEvents="none" />
        <View style={[styles.hint, { backgroundColor: 'rgba(0,0,0,0.55)' }]} pointerEvents="none">
          <AppText style={styles.hintText}>{looking ? 'Looking it up…' : 'Point at a barcode'}</AppText>
        </View>
      </View>
    );
  }

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={styles.topBar}>
        <IconButton icon="close" label="Done adding" onPress={close} />
        <AppText weight="bold" style={styles.topTitle}>
          Add food
        </AppText>
        <AppText variant="secondary" style={styles.count}>
          {addedCount ? `${addedCount} added` : ''}
        </AppText>
      </View>

      {camera}

      <View style={styles.bottom} onLayout={(e) => setBottomHeight(Math.round(e.nativeEvent.layout.height))}>
        <Button label="Type it instead" variant="secondary" icon="create-outline" onPress={openManual} />
        {addedCount > 0 ? <Button label="Done" variant="ghost" onPress={close} /> : null}
      </View>

      <Sheet visible={sheetOpen} onClose={() => setSheetOpen(false)} title={sheetTitle}>
        {note ? <AppText variant="secondary">{note}</AppText> : null}
        <ItemForm values={values} onChange={setValues} error={error} autoFocusName={!values.name} />
        <Button label="Add" loading={addItem.isPending} onPress={save} />
      </Sheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  topBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.sm },
  topTitle: { flex: 1, textAlign: 'center' },
  count: { width: 64, textAlign: 'right', paddingRight: spacing.sm },
  cameraBox: {
    flex: 1,
    margin: spacing.lg,
    borderRadius: radius.sheet,
    overflow: 'hidden',
    backgroundColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  frame: { width: '75%', aspectRatio: 1.6, borderWidth: 3, borderRadius: radius.row },
  hint: {
    position: 'absolute',
    bottom: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.row,
  },
  hintText: { color: '#FFFFFF' },
  message: { flex: 1, justifyContent: 'center', padding: spacing.xxl, gap: spacing.md },
  center: { textAlign: 'center' },
  bottom: { padding: spacing.lg, gap: spacing.sm },
});
