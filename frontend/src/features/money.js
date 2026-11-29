/** Shared pieces for the home, expense and loan screens. */
import {
  Car, ChevronLeft, ChevronRight, Ellipsis, GraduationCap, HeartPulse, House, Landmark, ReceiptText, ShoppingBag, Utensils, Wallet,
} from 'lucide-react-native';
import { useRef, useState } from 'react';
import { View } from 'react-native';

import { useMutation } from '../db/client';
import { recordPayment, removePayments } from '../db/moneyRepos';
import { monthName, toISODate } from '../domain/dates';
import { formatINR, paiseToDecimal, parseRupees } from '../domain/money';
import { addMonths, allocate, loanStatus } from '../domain/monthly';
import { useT } from '../i18n';
import { haptics } from '../services/haptics';
import { showToast } from '../store/ui';
import { Button, Field, IconButton } from '../ui/controls';
import { Sheet } from '../ui/Sheet';
import { T } from '../ui/Text';
import { radius, space, useTheme } from '../ui/theme';

export const CATEGORY_ICONS = {
  FOOD: Utensils, TRAVEL: Car, RENT: House, BILLS: ReceiptText, SHOPPING: ShoppingBag, HEALTH: HeartPulse, EDUCATION: GraduationCap, OTHER: Ellipsis,
};
export const LOAN_ICONS = { VEHICLE: Car, HOME: House, PERSONAL: Wallet, EDUCATION: GraduationCap, OTHER: Landmark };

export const periodLabel = (period, lang) => `${monthName(Number(period.slice(5)) - 1, lang)} ${period.slice(0, 4)}`;

export function IconTile({ icon: Icon, tone = 'primaryContainer', color = 'onPrimaryContainer', size = 42 }) {
  const { c } = useTheme();
  return (
    <View style={{ width: size, height: size, borderRadius: radius.md, backgroundColor: c[tone], alignItems: 'center', justifyContent: 'center' }}>
      <Icon size={size * 0.5} color={c[color]} />
    </View>
  );
}

export function MonthSwitcher({ period, onChange, max }) {
  const { c } = useTheme();
  const { t, lang } = useT();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', borderRadius: radius.full, borderWidth: 1, borderColor: c.divider, backgroundColor: c.surface }}>
      <IconButton icon={ChevronLeft} label={t('previousMonth')} onPress={() => onChange(addMonths(period, -1))} />
      <T variant="titleM" center style={{ flex: 1 }}>
        {periodLabel(period, lang)}
      </T>
      <IconButton icon={ChevronRight} label={t('nextMonth')} disabled={Boolean(max) && period >= max} onPress={() => onChange(addMonths(period, 1))} />
    </View>
  );
}

/** Records a loan payment; the amount is pre-filled with the instalment that is due. */
export function PaySheet({ loan, payments, onClose }) {
  if (!loan) return null;
  return <PayForm key={loan.id} loan={loan} payments={payments} onClose={onClose} />;
}

function PayForm({ loan, payments, onClose }) {
  const { t, lang } = useT();
  const mutate = useMutation();
  const status = loanStatus(loan, payments, toISODate());
  const due = status.payThisMonth || status.next?.remaining || 0;
  const [amount, setAmount] = useState(due ? paiseToDecimal(due).replace(/\.00$/, '') : '');
  const paise = parseRupees(amount);
  const parts = paise ? allocate(loan, payments, paise) : [];
  const usable = parts.reduce((sum, p) => sum + p.amountPaise, 0);

  const busy = useRef(false);
  const save = async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      const ids = await mutate(recordPayment, { loanId: loan.id, amountPaise: usable, paidOn: toISODate(), expected: status.totalPaid });
      haptics.success();
      onClose();
      showToast(t('paymentSaved'), { actionLabel: t('undo'), onAction: () => mutate(removePayments, ids) });
    } catch {
      busy.current = false;
    }
  };

  return (
    <Sheet
      visible
      onClose={onClose}
      title={`${t('markPaid')} · ${loan.name}`}
      footer={<Button label={usable ? t('payAmount', { amount: formatINR(usable) }) : t('markPaid')} disabled={!usable} onPress={save} />}
    >
      <Field label={t('amountPaid')} value={amount} onChangeText={(v) => setAmount(v.replace(/[^\d.]/g, ''))} keyboardType="decimal-pad" maxLength={12} />
      {parts.length ? (
        <T variant="bodyS" color="text2">
          {t('coversMonths', { months: parts.map((p) => periodLabel(p.period, lang)).join(', ') })}
        </T>
      ) : null}
      {paise && paise > usable ? (
        <T variant="bodyS" color="error">
          {t('moreThanLeft')}
        </T>
      ) : null}
      <View style={{ height: space.xs }} />
    </Sheet>
  );
}
