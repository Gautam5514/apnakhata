import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useMutation, useQuery } from '../../db/client';
import { createTxn, getParty, getTxn, updateTxn } from '../../db/repos';
import { paiseToExpression } from '../../domain/calc';
import { toISODate } from '../../domain/dates';
import { AmountEntry } from '../../features/AmountEntry';
import { useT } from '../../i18n';
import { showToast } from '../../store/ui';
import { Segmented } from '../../ui/controls';
import { goBack } from '../../ui/Screen';

/** New entry: ?partyId&direction[&amount]. Edit: ?id. */
export default function EntryScreen() {
  const params = useLocalSearchParams();
  const editing = Boolean(params.id);
  const { data: txn } = useQuery((db) => (editing ? getTxn(db, params.id) : Promise.resolve(null)), [params.id], null);
  const partyId = editing ? txn?.party_id : params.partyId;
  const { data: party } = useQuery((db) => (partyId ? getParty(db, partyId) : Promise.resolve(null)), [partyId], null);

  if (!party || (editing && !txn)) return <View style={{ flex: 1 }} />;
  return <Form party={party} txn={txn} initialDirection={params.direction} initialAmount={Number(params.amount) || 0} />;
}

function Form({ party, txn, initialDirection, initialAmount }) {
  const { t } = useT();
  const mutate = useMutation();
  const [direction, setDirection] = useState(txn?.direction || (initialDirection === 'GOT' ? 'GOT' : 'GAVE'));
  const [expr, setExpr] = useState(() => {
    const paise = txn?.amount_paise || initialAmount;
    return paise > 0 ? paiseToExpression(paise) : '';
  });
  const [date, setDate] = useState(txn?.entry_date || toISODate());
  const [note, setNote] = useState(txn?.note || '');
  const [photo, setPhoto] = useState(txn?.attachment_path || null);
  const [inCashbook, setInCashbook] = useState(Boolean(txn?.in_cashbook));
  const gave = direction === 'GAVE';
  const isSupplier = party.kind === 'SUPPLIER';

  const save = async (amountPaise) => {
    const values = { direction, amountPaise, entryDate: date, note, attachment: photo, inCashbook };
    if (txn) await mutate(updateTxn, txn.id, values);
    else await mutate(createTxn, { ...values, bookId: party.business_id, partyId: party.id });
    goBack();
    showToast(t('entrySaved'));
  };

  return (
    <AmountEntry
      title={txn ? t('editEntry') : t(gave ? 'youGaveTo' : 'youGotFrom', { name: party.name })}
      tone={gave ? 'gave' : 'got'}
      expr={expr}
      setExpr={setExpr}
      date={date}
      setDate={setDate}
      note={note}
      setNote={setNote}
      photo={photo}
      setPhoto={setPhoto}
      saveLabel={(amount) => t(gave ? 'saveGave' : 'saveGot', { amount })}
      onSave={save}
      top={
        txn ? (
          <Segmented
            value={direction}
            onChange={setDirection}
            options={[
              { value: 'GAVE', label: t(isSupplier ? 'payment' : 'gave') },
              { value: 'GOT', label: t(isSupplier ? 'purchase' : 'got') },
            ]}
          />
        ) : null
      }
      toggle={{ label: t('addToCashbook'), hint: t('addToCashbookHint'), value: inCashbook, onChange: setInCashbook }}
    />
  );
}
