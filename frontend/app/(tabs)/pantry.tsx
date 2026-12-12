import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { errorMessage } from '@/api/client';
import { usePantry } from '@/api/pantry';
import type { PantryItem } from '@/api/types';
import {
  Button,
  EmptyState,
  ErrorState,
  Fab,
  IconButton,
  LoadingState,
  Row,
  Screen,
  Section,
  TextField,
  AppText,
} from '@/components';
import { ExpiryStatus, expiryLabel, getExpiryStatus, isUseSoon, parseDate } from '@/lib/expiry';
import { formatQuantity } from '@/lib/format';
import { Colors, spacing } from '@/theme';

const STATUS_COLOR: Record<ExpiryStatus, keyof Colors> = {
  expired: 'danger',
  urgent: 'danger',
  soon: 'warning',
  fresh: 'muted',
  unknown: 'muted',
};

/** Home: what you have, and what to use first. */
export default function PantryScreen() {
  const router = useRouter();
  const pantry = usePantry();
  const [search, setSearch] = useState('');

  const { useSoon, everything } = useMemo(() => {
    const items = pantry.data ?? [];
    const query = search.trim().toLowerCase();
    return {
      useSoon: items.filter((i) => isUseSoon(getExpiryStatus(parseDate(i.expiryDate)))),
      everything: query ? items.filter((i) => i.name.toLowerCase().includes(query)) : items,
    };
  }, [pantry.data, search]);

  const profileButton = <IconButton icon="person-circle-outline" label="You: profile and settings" onPress={() => router.push('/account')} size={28} />;

  const renderRow = (item: PantryItem, showExpiry: boolean) => {
    const expiry = parseDate(item.expiryDate);
    const status = getExpiryStatus(expiry);
    const quantity = formatQuantity(item.quantity, item.unit);
    return (
      <Row
        key={item.id}
        title={item.name}
        subtitle={showExpiry ? quantity : status === 'fresh' || status === 'unknown' ? undefined : expiryLabel(expiry)}
        detail={showExpiry ? expiryLabel(expiry) : quantity}
        detailColor={showExpiry ? STATUS_COLOR[status] : 'muted'}
        onPress={() => router.push({ pathname: '/item/[id]', params: { id: item.id } })}
        accessibilityLabel={`${item.name}, ${quantity}, ${expiryLabel(expiry)}`}
      />
    );
  };

  let content;
  if (pantry.isPending) content = <LoadingState />;
  else if (pantry.isError)
    content = <ErrorState message={errorMessage(pantry.error)} onRetry={() => void pantry.refetch()} />;
  else if (pantry.data.length === 0)
    content = (
      <EmptyState
        icon="basket-outline"
        title="Your pantry is empty"
        message="Scan your first item to see what to use first."
        actionLabel="Add food"
        onAction={() => router.push('/add')}
      />
    );
  else
    content = (
      <>
        {useSoon.length > 0 ? (
          <Section title="Use soon">
            {useSoon.map((item) => renderRow(item, true))}
            <View style={styles.cookButton}>
              <Button
                label="Cook with these"
                variant="secondary"
                icon="restaurant-outline"
                onPress={() => router.push('/cook')}
              />
            </View>
          </Section>
        ) : null}
        <Section title="Everything">
          <View style={styles.search}>
            <TextField
              value={search}
              onChangeText={setSearch}
              placeholder="Search…"
              accessibilityLabel="Search pantry"
              returnKeyType="search"
              clearButtonMode="while-editing"
            />
          </View>
          {everything.length ? (
            everything.map((item) => renderRow(item, false))
          ) : (
            <AppText variant="secondary" style={styles.noResults}>
              Nothing matches "{search}".
            </AppText>
          )}
        </Section>
        {/* Room so the last row isn't hidden behind the + button. */}
        <View style={styles.fabSpace} />
      </>
    );

  return (
    <View style={styles.root}>
      <Screen title="Pantry" actions={profileButton} contentStyle={styles.grow}>
        {content}
      </Screen>
      {pantry.data?.length ? <Fab label="Add food" onPress={() => router.push('/add')} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  grow: { flexGrow: 1 },
  cookButton: { padding: spacing.lg },
  search: { paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  noResults: { paddingHorizontal: spacing.lg },
  fabSpace: { height: 88 },
});
