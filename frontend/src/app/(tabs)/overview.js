import { LinearGradient } from 'expo-linear-gradient';
import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ArrowDown, ArrowUp, Bell, ChevronDown, Eye, EyeOff, Landmark, ReceiptText, Store, User } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useQuery } from '../../db/client';
import { listExpenses, listLoans, listPayments } from '../../db/moneyRepos';
import { listParties } from '../../db/repos';
import { dashboardTotals } from '../../domain/balance';
import { formatDate } from '../../domain/dates';
import { loanStatus, monthOf, monthOverview } from '../../domain/monthly';
import { BookSwitcher } from '../../features/BookSwitcher';
import { IconTile, PaySheet, periodLabel } from '../../features/money';
import { useBook } from '../../features/useBook';
import { useToday } from '../../features/useToday';
import { useT } from '../../i18n';
import { useSaveSettings, useSettings } from '../../store/settings';
import { Button, Card, IconButton, Tap } from '../../ui/controls';
import { Money } from '../../ui/Money';
import { T } from '../../ui/Text';
import { radius, sizes, space, useTheme } from '../../ui/theme';

const EMPTY = { parties: [], loans: [], payments: [], expenses: [] };

function Tile({ label, paise, color, hidden, onPress }) {
  return (
    <Tap onPress={onPress} accessibilityLabel={label} style={{ flexGrow: 1, flexBasis: '45%' }}>
      <Card style={{ padding: space.lg, gap: space.xxs }}>
        <T variant="caption" color="text2">
          {label}
        </T>
        <Money paise={paise} variant="titleL" color={color} hidden={hidden} />
      </Card>
    </Tap>
  );
}

function Quick({ icon, label, tone, color, onPress }) {
  return (
    <Tap onPress={onPress} accessibilityLabel={label} style={styles.quick}>
      <IconTile icon={icon} tone={tone} color={color} size={54} />
      <T variant="caption" center numberOfLines={2}>
        {label}
      </T>
    </Tap>
  );
}

function Due({ item, hidden, onPay, color }) {
  const { c } = useTheme();
  const { t, lang } = useT();
  const loan = item.type === 'loan';
  const when = formatDate(item.date, lang, { year: false });
  return (
    <Tap
      scale={0.99}
      onPress={() => router.push(loan ? `/loan/${item.id}` : `/party/${item.id}`)}
      style={[styles.due, { backgroundColor: c.surface, borderColor: c.divider }]}
    >
      <IconTile icon={loan ? Landmark : User} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <T variant="titleM" numberOfLines={1}>
          {item.title}
        </T>
        <T variant="caption" color={item.overdue ? 'error' : 'text3'}>
          {t(item.overdue ? 'overdueSince' : 'dueDay', { date: when })}
        </T>
      </View>
      <View style={{ alignItems: 'flex-end', gap: space.xs }}>
        <Money paise={item.amount} color={color} hidden={hidden} />
        {onPay ? <Button label={t('paid')} tone="soft" height={36} onPress={onPay} /> : null}
      </View>
    </Tap>
  );
}

/** Everything in one place: what to pay this month, what to collect, loans and spending. */
export default function Overview() {
  const { c } = useTheme();
  const { t, lang } = useT();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const save = useSaveSettings();
  const hidden = useSettings((s) => s.hideAmounts);
  const { books, book } = useBook();
  const [switching, setSwitching] = useState(false);
  const [paying, setPaying] = useState(null);
  const today = useToday();
  const month = monthOf(today);

  const { data } = useQuery(
    async (db) =>
      book
        ? {
            parties: await listParties(db, book.id),
            loans: await listLoans(db, book.id),
            payments: await listPayments(db, book.id),
            expenses: await listExpenses(db, book.id, month),
          }
        : EMPTY,
    [book?.id, month],
    EMPTY,
  );

  const overview = monthOverview({ ...data, today });
  const totals = dashboardTotals(data.parties);
  // Finished and closed loans owe nothing.
  const loansLeft = data.loans.reduce((sum, l) => {
    const status = loanStatus(l, data.payments, today);
    return sum + (status.completed ? 0 : status.left || 0);
  }, 0);
  const spent = data.expenses.reduce((sum, e) => sum + e.amount_paise, 0);

  return (
    <View style={{ flex: 1 }}>
      {focused ? <StatusBar style="light" /> : null}
      <ScrollView contentContainerStyle={{ paddingBottom: space.xxl }}>
        <LinearGradient colors={[c.heroStart, c.heroEnd]} style={[styles.hero, { paddingTop: insets.top + space.sm }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Tap onPress={() => setSwitching(true)} style={styles.bookButton} accessibilityLabel={t('yourBooks')}>
              <View style={styles.bookIcon}>
                <Store size={20} color="#241700" />
              </View>
              <T variant="titleM" color="onHero" numberOfLines={1} style={{ flexShrink: 1 }}>
                {book?.name || ' '}
              </T>
              <ChevronDown size={20} color={c.onHero} />
            </Tap>
            <IconButton icon={hidden ? EyeOff : Eye} label={t(hidden ? 'showAmounts' : 'hideAmounts')} color="onHero" onPress={() => save({ hideAmounts: !hidden })} />
            <IconButton icon={Bell} label={t('reminders')} color="onHero" onPress={() => router.push('/reminders')} />
          </View>
          <View style={{ alignItems: 'center', paddingTop: space.sm }}>
            <T variant="label" color="onHeroMuted">
              {t('payThisMonth', { month: periodLabel(month, lang) })}
            </T>
            <Money paise={overview.payTotal} variant="amountXL" color="onHero" hidden={hidden} />
            <T variant="caption" color="onHeroMuted">
              {overview.pay.length ? t('paymentsDue', { count: overview.pay.length }) : t('nothingDue')}
            </T>
          </View>
        </LinearGradient>

        <View style={styles.body}>
          <Card style={styles.quickRow}>
            <Quick icon={ArrowUp} label={t('gaveMoney')} tone="gaveContainer" color="gave" onPress={() => router.push('/pick?direction=GAVE')} />
            <Quick icon={ArrowDown} label={t('tookMoney')} tone="gotContainer" color="got" onPress={() => router.push('/pick?direction=GOT')} />
            <Quick icon={ReceiptText} label={t('addExpense')} onPress={() => router.push('/expense/new')} />
            <Quick icon={Landmark} label={t('addLoan')} onPress={() => router.push('/loan/new')} />
          </Card>

          <View style={styles.tiles}>
            <Tile label={t('toCollect')} paise={totals.toCollect} color="gave" hidden={hidden} onPress={() => router.navigate('/')} />
            <Tile label={t('toPay')} paise={totals.toPay} color="got" hidden={hidden} onPress={() => router.navigate('/')} />
            <Tile label={t('loansLeft')} paise={loansLeft} hidden={hidden} onPress={() => router.push('/loans')} />
            <Tile label={t('spentThisMonth')} paise={spent} hidden={hidden} onPress={() => router.push('/expenses')} />
          </View>

          <T variant="label" color="text2">
            {t('toPaySoon')}
          </T>
          {overview.pay.map((item) => (
            <Due
              key={item.key}
              item={item}
              color="got"
              hidden={hidden}
              onPay={item.type === 'loan' ? () => setPaying(data.loans.find((l) => l.id === item.id)) : null}
            />
          ))}
          {overview.pay.length ? null : (
            <T variant="bodyS" color="text3">
              {t('nothingDueHint')}
            </T>
          )}

          {overview.collect.length ? (
            <>
              <T variant="label" color="text2">
                {t('toCollectSoon')}
              </T>
              {overview.collect.map((item) => (
                <Due key={item.key} item={item} color="gave" hidden={hidden} />
              ))}
            </>
          ) : null}
        </View>
      </ScrollView>
      <BookSwitcher visible={switching} onClose={() => setSwitching(false)} books={books} activeId={book?.id} />
      <PaySheet loan={paying} payments={data.payments} onClose={() => setPaying(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { paddingHorizontal: space.lg, paddingBottom: space.x5, borderBottomLeftRadius: radius.xl, borderBottomRightRadius: radius.xl, gap: space.xs },
  bookButton: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: sizes.target },
  bookIcon: { width: 38, height: 38, borderRadius: radius.sm + 2, backgroundColor: '#F2B544', alignItems: 'center', justifyContent: 'center' },
  body: { paddingHorizontal: space.lg, gap: space.md },
  quickRow: { flexDirection: 'row', marginTop: -space.xxl - space.xs, paddingVertical: space.md },
  quick: { flex: 1, alignItems: 'center', gap: space.xs, paddingHorizontal: space.xs },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  due: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth },
});
