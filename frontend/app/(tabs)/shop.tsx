import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { errorMessage } from '@/api/client';
import {
  shoppingApi,
  useAddShoppingItem,
  useClearChecked,
  useMoveCheckedToPantry,
  useRemoveShoppingItem,
  useShoppingList,
  useToggleShoppingItem,
} from '@/api/shopping';
import type { ShoppingItem } from '@/api/types';
import {
  AppText,
  Button,
  EmptyState,
  ErrorState,
  IconButton,
  LoadingState,
  Row,
  Screen,
  Section,
  Sheet,
  TextField,
} from '@/components';
import { showToast } from '@/stores/toast';
import { useQueryClient } from '@tanstack/react-query';
import { touch, spacing, useTheme } from '@/theme';

/** Search pages on quick-commerce apps. These are plain links: they don't fill a cart. */
const STORES = [
  { name: 'Blinkit', url: (q: string) => `https://blinkit.com/s/?q=${encodeURIComponent(q)}` },
  { name: 'Zepto', url: (q: string) => `https://www.zeptonow.com/search?query=${encodeURIComponent(q)}` },
];

/** What's missing: tick things off, then move them into the pantry. */
export default function ShopScreen() {
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const list = useShoppingList();
  const add = useAddShoppingItem();
  const toggle = useToggleShoppingItem();
  const remove = useRemoveShoppingItem();
  const clearChecked = useClearChecked();
  const moveToPantry = useMoveCheckedToPantry();
  const [draft, setDraft] = useState('');
  const [selected, setSelected] = useState<ShoppingItem | null>(null);

  const items = list.data ?? [];
  const toBuy = items.filter((i) => !i.checked);
  const bought = items.filter((i) => i.checked);

  const submit = (): void => {
    const name = draft.trim();
    if (!name) return;
    add.mutate({ name }, { onSuccess: () => setDraft(''), onError: (e) => showToast(errorMessage(e)) });
  };

  const removeItem = (item: ShoppingItem): void => {
    setSelected(null);
    remove.mutate(item.id, {
      onSuccess: () =>
        showToast(`${item.name} removed`, {
          label: 'Undo',
          onPress: () =>
            void shoppingApi
              .add(item.name, item.quantity ?? undefined)
              .then(() => queryClient.invalidateQueries({ queryKey: ['shopping'] })),
        }),
      onError: (e) => showToast(errorMessage(e)),
    });
  };

  const renderItem = (item: ShoppingItem) => (
    <Row
      key={item.id}
      title={item.name}
      subtitle={item.quantity ?? undefined}
      dimmed={item.checked}
      checked={item.checked}
      onPress={() => toggle.mutate({ id: item.id, checked: !item.checked })}
      accessibilityLabel={item.quantity ? `${item.name}, ${item.quantity}` : item.name}
      left={
        <Ionicons
          name={item.checked ? 'checkbox' : 'square-outline'}
          size={26}
          color={item.checked ? colors.primary : colors.muted}
        />
      }
      right={<IconButton icon="ellipsis-horizontal" label={`More for ${item.name}`} onPress={() => setSelected(item)} color="muted" />}
    />
  );

  let content;
  if (list.isPending) content = <LoadingState />;
  else if (list.isError) content = <ErrorState message={errorMessage(list.error)} onRetry={() => void list.refetch()} />;
  else if (items.length === 0)
    content = (
      <EmptyState
        icon="cart-outline"
        title="Your list is empty"
        message={'Type an item above, or tap "Add missing to list" on a recipe.'}
      />
    );
  else
    content = (
      <>
        {toBuy.length ? <Section title={`To buy · ${toBuy.length}`}>{toBuy.map(renderItem)}</Section> : null}
        {bought.length ? (
          <Section
            title={`Bought · ${bought.length}`}
            right={
              <Pressable
                accessibilityRole="button"
                onPress={() => clearChecked.mutate(undefined, { onError: (e) => showToast(errorMessage(e)) })}
                style={styles.clear}
              >
                <AppText variant="secondary" color="primary" weight="medium">
                  Clear
                </AppText>
              </Pressable>
            }
          >
            {bought.map(renderItem)}
          </Section>
        ) : null}
      </>
    );

  const footer = bought.length ? (
    <Button
      label={`Add ${bought.length} bought ${bought.length === 1 ? 'item' : 'items'} to pantry`}
      icon="basket-outline"
      loading={moveToPantry.isPending}
      onPress={() =>
        moveToPantry.mutate(undefined, {
          onSuccess: ({ moved }) => showToast(`${moved} added to your pantry`),
          onError: (e) => showToast(errorMessage(e)),
        })
      }
    />
  ) : undefined;

  return (
    <Screen title="Shop" contentStyle={styles.grow} footer={footer}>
      <View style={styles.addRow}>
        <View style={styles.addInput}>
          <TextField
            value={draft}
            onChangeText={setDraft}
            placeholder="Add an item, e.g. Bread"
            accessibilityLabel="New list item"
            returnKeyType="done"
            onSubmitEditing={submit}
            submitBehavior="submit"
          />
        </View>
        <IconButton icon="add-circle" label="Add to list" color="primary" size={36} onPress={submit} />
      </View>
      {content}

      <Sheet visible={!!selected} onClose={() => setSelected(null)} title={selected?.name}>
        {selected
          ? STORES.map((store) => (
              <Button
                key={store.name}
                label={`Find on ${store.name}`}
                variant="secondary"
                icon="open-outline"
                onPress={() => {
                  void Linking.openURL(store.url(selected.name));
                  setSelected(null);
                }}
              />
            ))
          : null}
        {selected ? <Button label="Remove from list" variant="danger" icon="trash-outline" onPress={() => removeItem(selected)} /> : null}
        <AppText variant="secondary">Store links open a search. They don't add anything to a cart.</AppText>
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grow: { flexGrow: 1 },
  addRow: { flexDirection: 'row', alignItems: 'center', paddingLeft: spacing.lg, paddingRight: spacing.sm, gap: spacing.xs },
  addInput: { flex: 1 },
  clear: { minHeight: touch, justifyContent: 'center', paddingHorizontal: spacing.sm },
});
