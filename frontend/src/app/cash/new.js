import { useLocalSearchParams } from 'expo-router';
import { Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { useMutation, useQuery } from '../../db/client';
import { deleteCash, getCash, restoreCash, saveCash } from '../../db/repos';
import { paiseToExpression } from '../../domain/calc';
import { toISODate } from '../../domain/dates';
import { AmountEntry } from '../../features/AmountEntry';
import { useBook } from '../../features/useBook';
import { useT } from '../../i18n';
import { showToast } from '../../store/ui';
import { Button, Segmented } from '../../ui/controls';
import { goBack } from '../../ui/Screen';
import { space } from '../../ui/theme';

/** New: ?direction&date. Edit: ?id. */
export default function CashScreen() {
  const params = useLocalSearchParams();
  const { book } = useBook();
  const { data: row } = useQuery((db) => (params.id ? getCash(db, params.id) : Promise.resolve(null)), [params.id], null);
  if (!book || (params.id && !row)) return <View style={{ flex: 1 }} />;
  return <Form book={book} row={row} params={params} />;
}

function Form({ book, row, params }) {
  const { t } = useT();
  const mutate = useMutation();
  const [direction, setDirection] = useState(row?.direction || (params.direction === 'OUT' ? 'OUT' : 'IN'));
  const [expr, setExpr] = useState(() => (row ? paiseToExpression(row.amount_paise) : ''));
  const [date, setDate] = useState(row?.entry_date || params.date || toISODate());
  const [note, setNote] = useState(row?.note || '');
  const [mode, setMode] = useState(row?.mode || 'CASH');
  const isIn = direction === 'IN';

  const save = async (amountPaise) => {
    await mutate(saveCash, { id: row?.id, bookId: book.id, direction, amountPaise, mode, note, entryDate: date });
    goBack();
    showToast(t('entrySaved'));
  };

  const remove = async () => {
    await mutate(deleteCash, row.id);
    goBack();
    showToast(t('entryDeleted'), { actionLabel: t('undo'), onAction: () => mutate(restoreCash, row.id) });
  };

  return (
    <AmountEntry
      title={t(isIn ? 'newCashIn' : 'newCashOut')}
      tone={isIn ? 'got' : 'gave'}
      expr={expr}
      setExpr={setExpr}
      date={date}
      setDate={setDate}
      note={note}
      setNote={setNote}
      saveLabel={(amount) => t(isIn ? 'saveCashIn' : 'saveCashOut', { amount })}
      onSave={save}
      top={
        <View style={{ gap: space.sm }}>
          {row ? (
            <Segmented
              value={direction}
              onChange={setDirection}
              options={[
                { value: 'IN', label: t('cashIn') },
                { value: 'OUT', label: t('cashOut') },
              ]}
            />
          ) : null}
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: 'CASH', label: t('cash') },
              { value: 'ONLINE', label: t('online') },
            ]}
          />
          {row ? <Button label={t('delete')} tone="danger" icon={Trash2} height={46} onPress={remove} /> : null}
        </View>
      }
    />
  );
}
