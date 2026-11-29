import { router } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { useQuery } from '../../db/client';
import { listExpenses } from '../../db/moneyRepos';
import { byCategory } from '../../domain/categories';
import { friendlyDate } from '../../domain/dates';
import { monthOf } from '../../domain/monthly';
import { CATEGORY_ICONS, IconTile, MonthSwitcher } from '../../features/money';
import { useBook } from '../../features/useBook';
import { useToday } from '../../features/useToday';
import { useT } from '../../i18n';
import { useSettings } from '../../store/settings';
import { Button, Card, Tap } from '../../ui/controls';
import { EmptyState } from '../../ui/EmptyState';
import { Money } from '../../ui/Money';
import { Header, Screen } from '../../ui/Screen';
import { T } from '../../ui/Text';
import { radius, space, useTheme } from '../../ui/theme';

export default function Expenses() {
  const { c } = useTheme();
  const { t, lang } = useT();
  const { book } = useBook();
  const hidden = useSettings((s) => s.hideAmounts);
  const current = monthOf(useToday());
  // Follows the current month until the user picks another.
  const [chosen, setPeriod] = useState(null);
  const period = chosen && chosen !== current ? chosen : current;
  const { data, loading } = useQuery((db) => (book ? listExpenses(db, book.id, period) : Promise.resolve([])), [book?.id, period], []);
  const total = data.reduce((sum, e) => sum + e.amount_paise, 0);
  const words = { today: t('today'), yesterday: t('yesterday'), tomorrow: t('tomorrow') };

  return (
    <Screen header={<Header title={t('expenses')} subtitle={book?.name} onBack={null} />}>
      <FlatList
        data={data}
        keyExtractor={(e) => e.id}
        contentContainerStyle={{ padding: space.lg }}
        ListHeaderComponent={
          <View style={{ gap: space.md, marginBottom: space.md }}>
            <MonthSwitcher period={period} onChange={setPeriod} max={current} />
            <Card>
              <View style={[styles.total, { backgroundColor: c.primaryContainer }]}>
                <T variant="label" color="onPrimaryContainer">
                  {t('totalSpent')}
                </T>
                <Money paise={total} variant="amountXL" color="onPrimaryContainer" hidden={hidden} />
              </View>
              {byCategory(data).map((row) => (
                <View key={row.category} style={styles.share}>
                  <View style={{ flexDirection: 'row' }}>
                    <T variant="bodyS" style={{ flex: 1 }}>
                      {t(`cat_${row.category}`)}
                    </T>
                    <Money paise={row.paise} variant="bodyS" hidden={hidden} />
                  </View>
                  <View style={[styles.track, { backgroundColor: c.surface2 }]}>
                    <View style={[styles.bar, { width: `${Math.max(2, row.share * 100)}%`, backgroundColor: c.primary }]} />
                  </View>
                </View>
              ))}
            </Card>
          </View>
        }
        renderItem={({ item }) => (
          <Tap
            scale={0.99}
            onPress={() => router.push({ pathname: '/expense/new', params: { id: item.id } })}
            style={[styles.row, { backgroundColor: c.surface, borderColor: c.divider }]}
          >
            <IconTile icon={CATEGORY_ICONS[item.category] || CATEGORY_ICONS.OTHER} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <T variant="label" numberOfLines={1}>
                {item.note || t(`cat_${item.category}`)}
              </T>
              <T variant="caption" color="text3">
                {`${friendlyDate(item.spent_on, lang, words)} · ${t(`cat_${item.category}`)}`}
              </T>
            </View>
            <Money paise={item.amount_paise} hidden={hidden} />
          </Tap>
        )}
        ListEmptyComponent={loading ? null : <EmptyState title={t('noExpenses')} body={t('noExpensesBody')} />}
      />
      <View style={[styles.footer, { borderTopColor: c.divider }]}>
        <Button label={t('addExpense')} icon={Plus} onPress={() => router.push('/expense/new')} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  total: { alignItems: 'center', padding: space.lg },
  share: { paddingHorizontal: space.lg, paddingVertical: space.sm, gap: space.xs },
  track: { height: 6, borderRadius: 3, overflow: 'hidden' },
  bar: { height: 6, borderRadius: 3 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, marginBottom: space.sm, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth },
  footer: { paddingHorizontal: space.lg, paddingVertical: space.sm, borderTopWidth: StyleSheet.hairlineWidth },
});
