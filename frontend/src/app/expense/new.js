import { useLocalSearchParams } from 'expo-router';
import { Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { useMutation, useQuery } from '../../db/client';
import { getExpense, saveExpense, setExpenseDeleted } from '../../db/moneyRepos';
import { paiseToExpression } from '../../domain/calc';
import { EXPENSE_CATEGORIES } from '../../domain/categories';
import { toISODate } from '../../domain/dates';
import { AmountEntry } from '../../features/AmountEntry';
import { CATEGORY_ICONS } from '../../features/money';
import { useBook } from '../../features/useBook';
import { useT } from '../../i18n';
import { showToast } from '../../store/ui';
import { Button, Chip } from '../../ui/controls';
import { goBack } from '../../ui/Screen';
import { space } from '../../ui/theme';

/** New expense, or ?id to edit one. */
export default function ExpenseScreen() {
  const { id } = useLocalSearchParams();
  const { book } = useBook();
  const { data: row } = useQuery((db) => (id ? getExpense(db, id) : Promise.resolve(null)), [id], null);
  if (!book || (id && !row)) return <View style={{ flex: 1 }} />;
  return <Form book={book} row={row} />;
}

function Form({ book, row }) {
  const { t } = useT();
  const mutate = useMutation();
  const [expr, setExpr] = useState(() => (row ? paiseToExpression(row.amount_paise) : ''));
  const [date, setDate] = useState(row?.spent_on || toISODate());
  const [note, setNote] = useState(row?.note || '');
  const [category, setCategory] = useState(row?.category || 'FOOD');

  const save = async (amountPaise) => {
    await mutate(saveExpense, { id: row?.id, bookId: book.id, amountPaise, category, note, spentOn: date });
    goBack();
    showToast(t('saved'));
  };

  const remove = async () => {
    await mutate(setExpenseDeleted, row.id, true);
    goBack();
    showToast(t('deleted'), { actionLabel: t('undo'), onAction: () => mutate(setExpenseDeleted, row.id, false) });
  };

  return (
    <AmountEntry
      title={t(row ? 'editExpense' : 'addExpense')}
      tone="gave"
      expr={expr}
      setExpr={setExpr}
      date={date}
      setDate={setDate}
      note={note}
      setNote={setNote}
      saveLabel={(amount) => t('saveExpense', { amount })}
      onSave={save}
      top={
        <View style={{ gap: space.sm }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, justifyContent: 'center' }}>
            {EXPENSE_CATEGORIES.map((key) => (
              <Chip key={key} icon={CATEGORY_ICONS[key]} label={t(`cat_${key}`)} selected={category === key} onPress={() => setCategory(key)} />
            ))}
          </View>
          {row ? <Button label={t('delete')} tone="danger" icon={Trash2} height={46} onPress={remove} /> : null}
        </View>
      }
    />
  );
}
