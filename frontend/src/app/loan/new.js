import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useMutation, useQuery } from '../../db/client';
import { getLoan, listPayments, saveLoan } from '../../db/moneyRepos';
import { LOAN_KINDS } from '../../domain/categories';
import { toISODate } from '../../domain/dates';
import { paiseToDecimal, parseRupees } from '../../domain/money';
import { addMonths, monthOf } from '../../domain/monthly';
import { LOAN_ICONS, periodLabel } from '../../features/money';
import { useBook } from '../../features/useBook';
import { useT } from '../../i18n';
import { haptics } from '../../services/haptics';
import { Button, Chip, Field, Segmented } from '../../ui/controls';
import { Header, Screen, goBack } from '../../ui/Screen';
import { T } from '../../ui/Text';
import { space } from '../../ui/theme';

/** New loan or EMI, or ?id to edit one. */
export default function LoanForm() {
  const { id } = useLocalSearchParams();
  const { t } = useT();
  const { book } = useBook();
  const { data: loan } = useQuery((db) => (id ? getLoan(db, id) : Promise.resolve(null)), [id], null);
  if (!book || (id && !loan)) return <Screen header={<Header title={t('addLoan')} />} />;
  return <Form book={book} loan={loan} />;
}

function Form({ book, loan }) {
  const { t, lang } = useT();
  const mutate = useMutation();
  const current = monthOf(toISODate());
  const { data: paid } = useQuery((db) => (loan ? listPayments(db, loan.business_id) : Promise.resolve([])), [loan?.business_id], []);
  const locked = Boolean(loan) && paid.some((p) => p.loan_id === loan.id);
  const [values, setValues] = useState({
    name: loan?.name || '',
    lender: loan?.lender || '',
    kind: loan?.kind || 'VEHICLE',
    emi: loan ? paiseToDecimal(loan.emi_paise).replace(/\.00$/, '') : '',
    dueDay: loan ? String(loan.due_day) : '5',
    startMonth: loan?.start_month || current,
    months: loan?.months ? String(loan.months) : '',
    note: loan?.note || '',
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (key) => (value) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors({});
  };
  const starts = [...new Set([values.startMonth, loan?.start_month, current, addMonths(current, 1)].filter(Boolean))].sort();

  const save = async () => {
    const emiPaise = parseRupees(values.emi);
    const dueDay = Number(values.dueDay);
    const months = values.months ? Number(values.months) : null;
    const next = {
      name: values.name.trim() ? '' : t('nameRequired'),
      emi: emiPaise ? '' : t('invalidAmount'),
      dueDay: dueDay >= 1 && dueDay <= 31 ? '' : t('dayInvalid'),
      months: months === null || (months >= 1 && months <= 600) ? '' : t('monthsInvalid'),
    };
    if (Object.values(next).some(Boolean)) {
      setErrors(next);
      return;
    }
    setSaving(true);
    await mutate(saveLoan, { ...values, id: loan?.id, bookId: loan?.business_id || book.id, emiPaise, dueDay, months });
    haptics.success();
    goBack();
  };

  return (
    <Screen
      scroll
      header={<Header title={t(loan ? 'editLoan' : 'addLoan')} />}
      footer={<Button label={t('save')} onPress={save} disabled={saving} />}
    >
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {LOAN_KINDS.map((kind) => (
          <Chip key={kind} icon={LOAN_ICONS[kind]} label={t(`loan_${kind}`)} selected={values.kind === kind} onPress={() => set('kind')(kind)} />
        ))}
      </View>
      <Field label={t('loanName')} placeholder={t('loanNameHint')} value={values.name} onChangeText={set('name')} error={errors.name} maxLength={60} autoFocus={!loan} />
      <Field label={t('lender')} hint={t('optional')} value={values.lender} onChangeText={set('lender')} maxLength={60} />
      <Field label={t('emiAmount')} placeholder="₹" value={values.emi} onChangeText={(v) => set('emi')(v.replace(/[^\d.]/g, ''))} error={errors.emi} keyboardType="decimal-pad" maxLength={12} />
      <Field label={t('dueDayLabel')} value={values.dueDay} onChangeText={(v) => set('dueDay')(v.replace(/\D/g, ''))} error={errors.dueDay} keyboardType="number-pad" maxLength={2} />
      <T variant="caption" color="text2">
        {t('firstDue')}
      </T>
      {locked ? (
        <T color="text2">{`${periodLabel(loan.start_month, lang)} · ${t('startLocked')}`}</T>
      ) : (
        <Segmented value={values.startMonth} onChange={set('startMonth')} options={starts.map((p) => ({ value: p, label: periodLabel(p, lang) }))} />
      )}
      <Field label={t(loan ? 'totalMonths' : 'monthsLeft')} hint={t('optional')} value={values.months} onChangeText={(v) => set('months')(v.replace(/\D/g, ''))} error={errors.months} keyboardType="number-pad" maxLength={3} />
      <Field label={t('note')} hint={t('optional')} value={values.note} onChangeText={set('note')} maxLength={140} />
    </Screen>
  );
}
