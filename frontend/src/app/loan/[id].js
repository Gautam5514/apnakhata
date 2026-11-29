import { router, useLocalSearchParams } from 'expo-router';
import { CheckCheck, Pencil, Trash2, X } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { useMutation, useQuery } from '../../db/client';
import { getLoan, listPayments, removePayments, restorePayment, setLoanClosed, setLoanDeleted } from '../../db/moneyRepos';
import { formatDate } from '../../domain/dates';
import { formatINR } from '../../domain/money';
import { addMonths, loanStatus, monthOf, schedule } from '../../domain/monthly';
import { PaySheet, periodLabel } from '../../features/money';
import { useToday } from '../../features/useToday';
import { useT } from '../../i18n';
import { confirmAction, showToast } from '../../store/ui';
import { Button, Card, IconButton, ListRow } from '../../ui/controls';
import { Money } from '../../ui/Money';
import { Header, Screen, goBack } from '../../ui/Screen';
import { T } from '../../ui/Text';
import { space, useTheme } from '../../ui/theme';

export default function LoanDetail() {
  const { id } = useLocalSearchParams();
  const { c } = useTheme();
  const { t, lang } = useT();
  const mutate = useMutation();
  const [paying, setPaying] = useState(false);
  const today = useToday();
  const { data: loan } = useQuery((db) => getLoan(db, id), [id], null);
  const { data: all } = useQuery((db) => (loan ? listPayments(db, loan.business_id) : Promise.resolve([])), [loan?.business_id], []);

  if (!loan || loan.deleted_at) return <Screen header={<Header title={t('loans')} />} />;

  const status = loanStatus(loan, all, today);
  const payments = all.filter((p) => p.loan_id === loan.id).reverse();
  // Past and current instalments, then the next few.
  const horizon = addMonths(loan.start_month > monthOf(today) ? loan.start_month : monthOf(today), 3);
  const rows = schedule(loan, all, horizon);
  const progress = status.left === null ? null : status.totalPaid / (status.totalPaid + status.left || 1);

  const remove = async () => {
    const ok = await confirmAction({ title: t('deleteLoanTitle', { name: loan.name }), message: t('deleteLoanBody'), confirmLabel: t('delete'), danger: true });
    if (!ok) return;
    await mutate(setLoanDeleted, loan.id, true);
    goBack();
    showToast(t('deleted'), { actionLabel: t('undo'), onAction: () => mutate(setLoanDeleted, loan.id, false) });
  };

  return (
    <Screen
      scroll
      header={
        <Header
          title={loan.name}
          subtitle={loan.lender || t(`loan_${loan.kind}`)}
          right={<IconButton icon={Pencil} label={t('edit')} onPress={() => router.push({ pathname: '/loan/new', params: { id: loan.id } })} />}
        />
      }
      footer={status.completed ? null : <Button label={t('markPaid')} icon={CheckCheck} onPress={() => setPaying(true)} />}
    >
      <Card>
        <View style={{ alignItems: 'center', padding: space.xl, backgroundColor: status.overdue ? c.gaveContainer : c.primaryContainer }}>
          <T variant="label" color={status.overdue ? 'error' : 'onPrimaryContainer'}>
            {t(status.completed ? 'loanDone' : status.overdue ? 'overdueAmount' : 'dueThisMonth')}
          </T>
          <Money paise={status.payThisMonth} variant="amountXL" />
          <T variant="caption" color="text2">
            {t('emiEvery', { amount: formatINR(loan.emi_paise), day: loan.due_day })}
          </T>
        </View>
        {progress !== null ? (
          <View style={{ height: 8, backgroundColor: c.surface2 }}>
            <View style={{ height: 8, width: `${Math.round(progress * 100)}%`, backgroundColor: c.got }} />
          </View>
        ) : null}
        <ListRow title={t('paidSoFar')} right={<Money paise={status.totalPaid} color="got" />} last={status.left === null} />
        {status.left !== null ? <ListRow title={t('loansLeft')} right={<Money paise={status.left} />} last /> : null}
      </Card>
      {loan.note ? <T color="text2">{loan.note}</T> : null}

      <T variant="label" color="text2">
        {t('monthlyPlan')}
      </T>
      <Card raised={false}>
        {rows.map((row, index) => {
          const paid = row.remaining === 0;
          const late = !paid && row.date < today;
          return (
            <ListRow
              key={row.period}
              title={periodLabel(row.period, lang)}
              subtitle={`${formatDate(row.date, lang, { year: false })} · ${t(paid ? 'paid' : late ? 'unpaid' : 'coming')}`}
              right={<Money paise={paid ? row.paid : row.remaining} color={paid ? 'got' : late ? 'error' : 'text'} />}
              last={index === rows.length - 1}
            />
          );
        })}
      </Card>

      {payments.length ? (
        <>
          <T variant="label" color="text2">
            {t('paymentsMade')}
          </T>
          <Card raised={false}>
            {payments.map((p, index) => (
              <ListRow
                key={p.id}
                title={formatINR(p.amount_paise)}
                subtitle={`${periodLabel(p.period, lang)} · ${formatDate(p.paid_on, lang)}`}
                right={
                  <IconButton
                    icon={X}
                    label={t('delete')}
                    color="error"
                    onPress={async () => {
                      await mutate(removePayments, [p.id]);
                      showToast(t('deleted'), { actionLabel: t('undo'), onAction: () => mutate(restorePayment, p.id) });
                    }}
                  />
                }
                last={index === payments.length - 1}
              />
            ))}
          </Card>
        </>
      ) : null}

      <Button label={t(loan.closed_at ? 'reopenLoan' : 'closeLoan')} tone="outline" onPress={() => mutate(setLoanClosed, loan.id, !loan.closed_at)} />
      <Button label={t('deleteLoan')} icon={Trash2} tone="danger" onPress={remove} />
      <PaySheet loan={paying ? loan : null} payments={all} onClose={() => setPaying(false)} />
    </Screen>
  );
}
