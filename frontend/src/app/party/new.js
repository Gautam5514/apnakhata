import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { useMutation, useQuery } from '../../db/client';
import { createParty, listParties } from '../../db/repos';
import { toISODate } from '../../domain/dates';
import { isEmail, normalisePhone } from '../../domain/links';
import { parseRupees } from '../../domain/money';
import { PartyFields } from '../../features/PartyFields';
import { useBook } from '../../features/useBook';
import { useT } from '../../i18n';
import { haptics } from '../../services/haptics';
import { confirmAction, showToast } from '../../store/ui';
import { Button, Field, Segmented } from '../../ui/controls';
import { Header, Screen } from '../../ui/Screen';
import { T } from '../../ui/Text';

export default function NewParty() {
  const params = useLocalSearchParams();
  const { t } = useT();
  const { book } = useBook();
  const mutate = useMutation();
  const [values, setValues] = useState({
    kind: params.kind === 'SUPPLIER' ? 'SUPPLIER' : 'CUSTOMER',
    name: params.name || '',
    phone: '',
    email: '',
    address: '',
  });
  // Until chosen, an opening balance is what a supplier usually leaves (I owe) or a customer (they owe).
  const [chosenDirection, setDirection] = useState(null);
  const direction = chosenDirection || (values.kind === 'SUPPLIER' ? 'GOT' : 'GAVE');
  const [opening, setOpening] = useState('');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const { data: existing } = useQuery((db) => (book ? listParties(db, book.id) : Promise.resolve([])), [book?.id], []);

  const set = (patch) => {
    setValues((v) => ({ ...v, ...patch }));
    setErrors({});
  };

  const save = async () => {
    const openingPaise = opening.trim() ? parseRupees(opening) : 0;
    if (values.email.trim() && !isEmail(values.email)) {
      showToast(t('emailInvalid'), { tone: 'error' });
      return;
    }
    const nextErrors = {
      name: values.name.trim() ? '' : t('nameRequired'),
      opening: openingPaise === null ? t('invalidAmount') : '',
    };
    if (nextErrors.name || nextErrors.opening) {
      setErrors(nextErrors);
      return;
    }
    const phone = normalisePhone(values.phone);
    const twin = phone && existing.find((p) => normalisePhone(p.phone) === phone);
    if (twin) {
      const proceed = await confirmAction({
        title: t('duplicatePhoneTitle'),
        message: t('duplicatePhoneBody', { name: twin.name }),
        confirmLabel: t('saveAnyway'),
      });
      if (!proceed) return;
    }
    setSaving(true);
    const id = await mutate(createParty, {
      ...values,
      bookId: book.id,
      opening: { direction, amountPaise: openingPaise, entryDate: toISODate() },
    });
    haptics.success();
    // Coming from "gave money" or "took money": go straight to the amount.
    if (params.then) router.replace({ pathname: '/entry/new', params: { partyId: id, direction: params.then } });
    else router.replace(`/party/${id}`);
  };

  return (
    <Screen
      scroll
      header={<Header title={t(values.kind === 'SUPPLIER' ? 'newSupplier' : 'newCustomer')} />}
      footer={<Button label={t('save')} onPress={save} disabled={saving || !book} />}
    >
      <PartyFields values={values} set={set} nameError={errors.name} autoFocus />
      {params.then ? null : (
        <>
      <T variant="label" color="text2">
        {t('openingBalance')}
        <T variant="caption" color="text3">{`  ${t('optional')}`}</T>
      </T>
      <Segmented
        value={direction}
        onChange={setDirection}
        options={[
          { value: 'GAVE', label: t('openingTheyOwe') },
          { value: 'GOT', label: t('openingIOwe') },
        ]}
      />
      <Field
        placeholder="₹ 0"
        value={opening}
        onChangeText={(v) => {
          setOpening(v.replace(/[^\d.,]/g, ''));
          setErrors({});
        }}
        error={errors.opening}
        keyboardType="decimal-pad"
        maxLength={14}
        accessibilityLabel={t('amount')}
      />
        </>
      )}
    </Screen>
  );
}
