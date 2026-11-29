import { router } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';

import { useQuery } from '../db/client';
import { listParties } from '../db/repos';
import { dueInfo } from '../features/due';
import { useBook } from '../features/useBook';
import { useT } from '../i18n';
import { Avatar } from '../ui/Avatar';
import { Button, Tap } from '../ui/controls';
import { EmptyState } from '../ui/EmptyState';
import { Money } from '../ui/Money';
import { Header, Screen } from '../ui/Screen';
import { T } from '../ui/Text';
import { radius, space, useTheme } from '../ui/theme';

const RANK = { overdue: 0, today: 1, upcoming: 2 };

/** Everyone who owes money, most urgent first. Messages are reviewed one by one. */
export default function Reminders() {
  const { c } = useTheme();
  const { t, lang } = useT();
  const { book } = useBook();
  const { data, loading } = useQuery((db) => (book ? listParties(db, book.id) : Promise.resolve([])), [book?.id], []);
  const owing = data
    .filter((p) => p.balance_paise > 0)
    .map((p) => ({ ...p, info: dueInfo(p, t, lang) }))
    .sort((a, b) => (RANK[a.info?.state] ?? 3) - (RANK[b.info?.state] ?? 3) || b.balance_paise - a.balance_paise);

  return (
    <Screen header={<Header title={t('reminders')} subtitle={book?.name} />}>
      <FlatList
        data={owing}
        keyExtractor={(p) => p.id}
        contentContainerStyle={{ padding: space.lg }}
        ListHeaderComponent={
          owing.length ? (
            <T variant="bodyS" color="text2" style={{ marginBottom: space.md }}>
              {t('remindersIntro')}
            </T>
          ) : null
        }
        renderItem={({ item }) => (
          <Tap
            scale={0.99}
            onPress={() => router.push(`/party/${item.id}`)}
            style={[styles.row, { backgroundColor: c.surface, borderColor: c.divider }]}
          >
            <Avatar name={item.name} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <T variant="titleM" numberOfLines={1}>
                {item.name}
              </T>
              <Money paise={item.balance_paise} variant="label" color="gave" />
              {item.info ? (
                <T variant="caption" color={item.info.color}>
                  {item.info.text}
                </T>
              ) : null}
            </View>
            <Button label={t('remind')} tone="soft" height={48} onPress={() => router.push(`/party/${item.id}/remind`)} />
          </Tap>
        )}
        ListEmptyComponent={loading ? null : <EmptyState kind="done" title={t('noReminders')} />}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, marginBottom: space.sm, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth },
});
