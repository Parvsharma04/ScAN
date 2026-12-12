import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { errorMessage } from '@/api/client';
import { pantryApi, usePantry, useRemovePantryItem, useUpdatePantryItem } from '@/api/pantry';
import { useQueryClient } from '@tanstack/react-query';
import {
  AppText,
  Button,
  EmptyState,
  ItemForm,
  ItemFormValues,
  LoadingState,
  Screen,
  toApiItem,
  validateItem,
} from '@/components';
import { showToast } from '@/stores/toast';
import { spacing } from '@/theme';

/** Edit a pantry item, or mark it "Used up" (with Undo). */
export default function EditItemScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const pantry = usePantry();
  const update = useUpdatePantryItem();
  const remove = useRemovePantryItem();
  const item = pantry.data?.find((i) => i.id === id);
  const [values, setValues] = useState<ItemFormValues | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (item && !values) {
      setValues({
        name: item.name,
        quantity: String(item.quantity),
        unit: item.unit,
        expiryDate: item.expiryDate ? item.expiryDate.slice(0, 10) : null,
      });
    }
  }, [item, values]);

  if (pantry.isPending) return <LoadingState />;
  if (!item || !values) {
    return (
      <Screen edges={[]} scroll={false}>
        <EmptyState
          icon="help-circle-outline"
          title="This item is gone"
          message="It may have been used up already."
          actionLabel="Back to pantry"
          onAction={() => router.back()}
        />
      </Screen>
    );
  }

  const save = (): void => {
    const problem = validateItem(values);
    if (problem) return setError(problem);
    update.mutate(
      { id: item.id, changes: toApiItem(values) },
      { onSuccess: () => router.back(), onError: (e) => setError(errorMessage(e)) },
    );
  };

  const usedUp = (): void => {
    remove.mutate(item.id, {
      onSuccess: (removed) => {
        router.back();
        showToast(`${removed.name} used up`, {
          label: 'Undo',
          onPress: () =>
            void pantryApi
              .add({
                name: removed.name,
                quantity: removed.quantity,
                unit: removed.unit,
                expiryDate: removed.expiryDate,
                source: removed.source === 'scan' ? 'scan' : 'manual',
                barcode: removed.barcode ?? undefined,
                brand: removed.brand ?? undefined,
                imageUrl: removed.imageUrl ?? undefined,
              })
              .then(() => queryClient.invalidateQueries({ queryKey: ['pantry'] })),
        });
      },
      onError: (e) => setError(errorMessage(e)),
    });
  };

  return (
    <Screen
      edges={[]}
      footer={
        <>
          <Button label="Save" loading={update.isPending} onPress={save} />
          <Button label="Used up" variant="ghost" icon="checkmark-done" loading={remove.isPending} onPress={usedUp} />
        </>
      }
    >
      <View style={styles.body}>
        {item.brand ? <AppText variant="secondary">{item.brand}</AppText> : null}
        <ItemForm values={values} onChange={setValues} error={error} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { padding: spacing.lg, gap: spacing.sm },
});
