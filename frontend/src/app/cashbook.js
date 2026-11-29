import { router } from 'expo-router';
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Link2 } from 'lucide-react-native';
import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { useQuery } from '../db/client';
import { cashDay } from '../db/repos';
import { addDays, formatTime, friendlyDate } from '../domain/dates';
import { useBook } from '../features/useBook';
import { useToday } from '../features/useToday';
import { useT } from '../i18n';
import { useSettings } from '../store/settings';
import { Button, Card, IconButton, Tap } from '../ui/controls';
import { DateSheet } from '../ui/DateSheet';
import { EmptyState } from '../ui/EmptyState';
import { Money } from '../ui/Money';
import { Header, Screen } from '../ui/Screen';
import { T } from '../ui/Text';
import { radius, sizes, space, useTheme } from '../ui/theme';

const EMPTY = { rows: [], opening: 0, totalIn: 0, totalOut: 0, closing: 0 };

function Figure({ label, paise, color = 'text', hidden }) {
  return (
    <View style={{ flex: 1 }}>
      <T variant="caption" color="text2" numberOfLines={1}>
        {label}
      </T>
      <Money paise={paise} color={color} hidden={hidden} />
    </View>
  );
}

export default function Cashbook() {
  const { c } = useTheme();
  const { t, lang } = useT();
  const { book } = useBook();
  const hidden = useSettings((s) => s.hideAmounts);
  const today = useToday();
  // Follows today until the user picks another day.
  const [chosen, setDate] = useState(null);
  const date = chosen && chosen !== today ? chosen : today;
  const [calendar, setCalendar] = useState(false);
  const { data, loading } = useQuery((db) => (book ? cashDay(db, book.id, date) : Promise.resolve(EMPTY)), [book?.id, date], EMPTY);
  const words = { today: t('today'), yesterday: t('yesterday'), tomorrow: t('tomorrow') };
  const add = (direction) => router.push({ pathname: '/cash/new', params: { direction, date } });

  return (
    <Screen header={<Header title={t('cashbook')} subtitle={book?.name} />}>
      <FlatList
        data={data.rows}
        keyExtractor={(row) => row.id}
        contentContainerStyle={{ padding: space.lg }}
        ListHeaderComponent={
          <View style={{ gap: space.md, marginBottom: space.md }}>
            <View style={[styles.dateBar, { backgroundColor: c.surface, borderColor: c.divider }]}>
              <IconButton icon={ChevronLeft} label={t('previousDay')} onPress={() => setDate(addDays(date, -1))} />
              <Tap onPress={() => setCalendar(true)} style={styles.dateButton}>
                <T variant="titleM">{friendlyDate(date, lang, words)}</T>
              </Tap>
              <IconButton icon={ChevronRight} label={t('nextDay')} disabled={date >= today} onPress={() => setDate(addDays(date, 1))} />
            </View>
            <Card>
              <View style={[styles.hero, { backgroundColor: c.primaryContainer }]}>
                <T variant="label" color="onPrimaryContainer">
                  {t('cashInHand')}
                </T>
                <Money paise={data.closing} variant="amountXL" color="onPrimaryContainer" hidden={hidden} />
                {data.closing < 0 ? (
                  <T variant="caption" color="error">
                    − {t('cashOut')}
                  </T>
                ) : null}
              </View>
              <View style={styles.figures}>
                <Figure label={t('openingCash')} paise={data.opening} hidden={hidden} />
                <Figure label={`↓ ${t('totalIn')}`} paise={data.totalIn} color="got" hidden={hidden} />
                <Figure label={`↑ ${t('totalOut')}`} paise={data.totalOut} color="gave" hidden={hidden} />
              </View>
            </Card>
          </View>
        }
        renderItem={({ item }) => {
          const isIn = item.direction === 'IN';
          const Arrow = isIn ? ArrowDown : ArrowUp;
          return (
            <Tap
              scale={0.99}
              onPress={() => router.push(item.source_txn_id ? `/entry/${item.source_txn_id}` : { pathname: '/cash/new', params: { id: item.id } })}
              style={[styles.row, { backgroundColor: c.surface, borderColor: c.divider }]}
            >
              <View style={[styles.arrow, { backgroundColor: isIn ? c.gotContainer : c.gaveContainer }]}>
                <Arrow size={20} color={isIn ? c.got : c.gave} strokeWidth={2.5} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <T variant="label" numberOfLines={1}>
                  {item.party_name || item.note || t(isIn ? 'cashIn' : 'cashOut')}
                </T>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
                  {item.source_txn_id ? <Link2 size={13} color={c.text3} /> : null}
                  <T variant="caption" color="text3" numberOfLines={1} style={{ flexShrink: 1 }}>
                    {[formatTime(item.created_at), t(item.mode === 'CASH' ? 'cash' : 'online'), item.source_txn_id ? t('fromLedger') : item.party_name ? item.note : null]
                      .filter(Boolean)
                      .join(' · ')}
                  </T>
                </View>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Money paise={item.amount_paise} color={isIn ? 'got' : 'gave'} hidden={hidden} />
                <T variant="caption" color="text3">
                  {t(isIn ? 'cashIn' : 'cashOut')}
                </T>
              </View>
            </Tap>
          );
        }}
        ListEmptyComponent={loading ? null : <EmptyState title={t('emptyCashTitle')} body={t('emptyCashBody')} />}
      />
      <View style={[styles.footer, { borderTopColor: c.divider, backgroundColor: c.surface }]}>
        <Button label={t('cashIn')} icon={ArrowDown} tone="got" height={sizes.moneyButton} style={{ flex: 1 }} onPress={() => add('IN')} />
        <Button label={t('cashOut')} icon={ArrowUp} tone="gave" height={sizes.moneyButton} style={{ flex: 1 }} onPress={() => add('OUT')} />
      </View>
      <DateSheet visible={calendar} onClose={() => setCalendar(false)} value={date} max={today} onChange={setDate} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  dateBar: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.full, borderWidth: 1 },
  dateButton: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: sizes.target },
  hero: { alignItems: 'center', padding: space.lg },
  figures: { flexDirection: 'row', gap: space.md, padding: space.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: sizes.row, padding: space.md, marginBottom: space.sm, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth },
  arrow: { width: 40, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  footer: { flexDirection: 'row', gap: space.md, paddingHorizontal: space.lg, paddingVertical: space.md, borderTopWidth: StyleSheet.hairlineWidth },
});
