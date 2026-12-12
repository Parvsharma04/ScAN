import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { dateInDays, daysLeft, EXPIRY_PRESETS, expiryLabel, parseDate } from '../lib/expiry';
import { UNITS } from '../lib/preferences';
import { spacing } from '../theme';
import { AppText } from './AppText';
import { Chip } from './Chip';
import { IconButton } from './IconButton';
import { TextField } from './TextField';

export interface ItemFormValues {
  name: string;
  quantity: string;
  unit: string;
  /** YYYY-MM-DD, or null for no date. */
  expiryDate: string | null;
}

export const emptyItem: ItemFormValues = { name: '', quantity: '1', unit: 'pcs', expiryDate: null };

interface ItemFormProps {
  values: ItemFormValues;
  onChange: (values: ItemFormValues) => void;
  /** Shown under the form, e.g. from validateItem. */
  error?: string | null;
  autoFocusName?: boolean;
}

/** Name, quantity, unit and expiry. Used by "Add food" and "Edit item". */
export function ItemForm({ values, onChange, error, autoFocusName }: ItemFormProps) {
  const set = (changes: Partial<ItemFormValues>): void => onChange({ ...values, ...changes });
  const [showAllDates, setShowAllDates] = useState(false);

  const quantity = Number(values.quantity.replace(',', '.'));
  const step = values.unit === 'g' || values.unit === 'ml' ? 50 : 1;
  const bump = (delta: number): void => {
    const next = Math.max(0, (Number.isFinite(quantity) ? quantity : 0) + delta);
    set({ quantity: String(Math.round(next * 100) / 100) });
  };

  const currentDays = daysLeft(parseDate(values.expiryDate));
  const matchesPreset = EXPIRY_PRESETS.some((p) => p.days === currentDays);
  const presets = showAllDates ? EXPIRY_PRESETS : EXPIRY_PRESETS.slice(0, 6);

  return (
    <View style={styles.form}>
      <TextField
        label="Name"
        value={values.name}
        onChangeText={(name) => set({ name })}
        placeholder="e.g. Milk"
        autoCapitalize="words"
        autoFocus={autoFocusName}
        returnKeyType="done"
      />

      <View style={styles.group}>
        <AppText variant="secondary">Quantity</AppText>
        <View style={styles.quantityRow}>
          <IconButton icon="remove-circle-outline" label="Less" onPress={() => bump(-step)} color="primary" />
          <TextField
            value={values.quantity}
            onChangeText={(text) => set({ quantity: text.replace(/[^0-9.,]/g, '') })}
            keyboardType="decimal-pad"
            accessibilityLabel="Quantity"
            style={styles.quantityInput}
          />
          <IconButton icon="add-circle-outline" label="More" onPress={() => bump(step)} color="primary" />
        </View>
        <View style={styles.chips}>
          {UNITS.map((unit) => (
            <Chip key={unit} label={unit} selected={values.unit === unit} onPress={() => set({ unit })} />
          ))}
        </View>
      </View>

      <View style={styles.group}>
        <AppText variant="secondary">
          Expires: {values.expiryDate ? expiryLabel(parseDate(values.expiryDate)) : 'no date'}
        </AppText>
        <View style={styles.chips}>
          {!matchesPreset && values.expiryDate ? (
            <Chip label={expiryLabel(parseDate(values.expiryDate))} selected onPress={() => undefined} />
          ) : null}
          {presets.map((preset) => (
            <Chip
              key={preset.label}
              label={preset.label}
              selected={preset.days === null ? values.expiryDate === null : currentDays === preset.days}
              onPress={() => set({ expiryDate: preset.days === null ? null : dateInDays(preset.days) })}
            />
          ))}
          {!showAllDates ? <Chip label="More…" selected={false} onPress={() => setShowAllDates(true)} /> : null}
        </View>
      </View>

      {error ? (
        <AppText variant="secondary" color="danger" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

/** Checks the form and returns a message to show, or null when it's fine. */
export function validateItem(values: ItemFormValues): string | null {
  if (values.name.trim().length < 2) return 'Enter a name, like "Milk".';
  const quantity = Number(values.quantity.replace(',', '.'));
  if (!Number.isFinite(quantity) || quantity <= 0) return 'Quantity must be more than 0.';
  return null;
}

/** Form values → API body. */
export function toApiItem(values: ItemFormValues): { name: string; quantity: number; unit: string; expiryDate: string | null } {
  return {
    name: values.name.trim(),
    quantity: Number(values.quantity.replace(',', '.')),
    unit: values.unit,
    expiryDate: values.expiryDate,
  };
}

const styles = StyleSheet.create({
  form: { gap: spacing.lg },
  group: { gap: spacing.sm },
  quantityRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  quantityInput: { width: 96, textAlign: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
