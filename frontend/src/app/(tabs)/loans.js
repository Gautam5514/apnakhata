import { router } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useQuery } from '../../db/client';
import { listLoans, listPayments } from '../../db/moneyRepos';
import { formatDate } from '../../domain/dates';
import { formatINR } from '../../domain/money';
import { loanStatus } from '../../domain/monthly';
import { IconTile, LOAN_ICONS, PaySheet } from '../../features/money';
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

const EMPTY = { loans: [], payments: [] };

export default function Loans() {
  const { c } = useTheme();
  const { t, lang } = useT();
  const { book } = useBook();
  const hidden = useSettings((s) => s.hideAmounts);
  const today = useToday();
  const [paying, setPaying] = useState(null);
  const { data, loading } = useQuery(
    async (db) => (book ? { loans: await listLoans(db, book.id), payments: await listPayments(db, book.id) } : EMPTY),
    [book?.id],
    EMPTY,
  );
  const rows = data.loans.map((loan) => ({ loan, status: loanStatus(loan, data.payments, today) }));
  const open = rows.filter((r) => !r.status.completed).sort((a, b) => (a.status.next?.date || '').localeCompare(b.status.next?.date || ''));
  const done = rows.filter((r) => r.status.completed);
  const thisMonth = open.reduce((sum, r) => sum + r.status.payThisMonth, 0);
  const left = open.reduce((sum, r) => sum + (r.status.left || 0), 0);

  const card = ({ loan, status }) => (
    <View key={loan.id} style={[styles.row, { backgroundColor: c.surface, borderColor: c.divider }]}>
      <Tap scale={0.99} onPress={() => router.push(`/loan/${loan.id}`)} style={styles.rowMain}>
        <IconTile icon={LOAN_ICONS[loan.kind] || LOAN_ICONS.OTHER} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <T variant="titleM" numberOfLines={1}>
            {loan.name}
          </T>
          <T variant="caption" color={status.overdue ? 'error' : 'text3'}>
            {status.completed
              ? t('loanDone')
              : status.next
                ? t(status.overdue ? 'overdueSince' : 'dueDay', { date: formatDate(status.next.date, lang, { year: false }) })
                : ''}
          </T>
          {status.left !== null && !status.completed ? (
            <T variant="caption" color="text3">
              {t('leftAmount', { amount: hidden ? '₹ ••••' : formatINR(status.left) })}
            </T>
          ) : null}
        </View>
      </Tap>
      <View style={{ alignItems: 'flex-end', gap: space.xs }}>
        <Money paise={status.payThisMonth || loan.emi_paise} hidden={hidden} color={status.payThisMonth ? 'got' : 'text'} />
        {status.completed ? null : status.payThisMonth ? (
          <Button label={t('paid')} tone="soft" height={36} onPress={() => setPaying(loan)} />
        ) : (
          <T variant="caption" color="text3">
            {t('perMonth')}
          </T>
        )}
      </View>
    </View>
  );

  return (
    <Screen header={<Header title={t('loans')} subtitle={t('loansSubtitle')} onBack={null} />}>
      <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.sm }}>
        {open.length ? (
          <Card style={{ flexDirection: 'row', padding: space.lg, marginBottom: space.sm, gap: space.lg }}>
            <View style={{ flex: 1 }}>
              <T variant="caption" color="text2">
                {t('dueThisMonth')}
              </T>
              <Money paise={thisMonth} variant="headline" color="got" hidden={hidden} />
            </View>
            <View style={{ flex: 1 }}>
              <T variant="caption" color="text2">
                {t('loansLeft')}
              </T>
              <Money paise={left} variant="headline" hidden={hidden} />
            </View>
          </Card>
        ) : null}
        {open.map(card)}
        {done.length ? (
          <>
            <T variant="label" color="text2">
              {t('finishedLoans')}
            </T>
            {done.map(card)}
          </>
        ) : null}
        {!loading && !rows.length ? <EmptyState title={t('noLoans')} body={t('noLoansBody')} /> : null}
      </ScrollView>
      <View style={[styles.footer, { borderTopColor: c.divider }]}>
        <Button label={t('addLoan')} icon={Plus} onPress={() => router.push('/loan/new')} />
      </View>
      <PaySheet loan={paying} payments={data.payments} onClose={() => setPaying(null)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  rowMain: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: space.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth },
  footer: { paddingHorizontal: space.lg, paddingVertical: space.sm, borderTopWidth: StyleSheet.hairlineWidth },
});
