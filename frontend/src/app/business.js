import { useLocalSearchParams } from 'expo-router';
import { AtSign, MapPin, Phone, Store, Trash2 } from 'lucide-react-native';
import { useRef, useState } from 'react';

import { useMutation } from '../db/client';
import { createBook, deleteBook, updateBook } from '../db/repos';
import { isValidVpa } from '../domain/links';
import { useBook } from '../features/useBook';
import { useT } from '../i18n';
import { useSaveSettings } from '../store/settings';
import { confirmAction, showToast } from '../store/ui';
import { Button, Field } from '../ui/controls';
import { Header, Screen, goBack } from '../ui/Screen';

/** Edit the active book, or create one with ?new=1. */
export default function Business() {
  const { new: creating } = useLocalSearchParams();
  const { t } = useT();
  const { book, books } = useBook();
  if (!creating && !book) return <Screen header={<Header title={t('businessProfile')} />} />;
  return <Form key={creating ? 'new' : book.id} book={creating ? null : book} books={books} />;
}

function Form({ book, books }) {
  const { t } = useT();
  const mutate = useMutation();
  const saveSettings = useSaveSettings();
  const [values, setValues] = useState({
    name: book?.name || '',
    phone: book?.phone || '',
    address: book?.address || '',
    upi_vpa: book?.upi_vpa || '',
  });
  const [errors, setErrors] = useState({});
  const saving = useRef(false);
  const set = (key) => (value) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors({});
  };

  const save = async () => {
    const vpa = values.upi_vpa.trim();
    const next = {
      name: values.name.trim() ? '' : t('nameRequired'),
      upi_vpa: vpa && !isValidVpa(vpa) ? t('upiInvalid') : '',
    };
    if (next.name || next.upi_vpa) {
      setErrors(next);
      return;
    }
    if (saving.current) return;
    saving.current = true;
    if (book) {
      await mutate(updateBook, book.id, { ...values, upi_vpa: vpa });
    } else {
      const id = await mutate(createBook, values);
      if (vpa || values.address) await mutate(updateBook, id, { ...values, upi_vpa: vpa });
      await saveSettings({ activeBookId: id });
    }
    goBack();
    showToast(t('saved'));
  };

  const remove = async () => {
    const ok = await confirmAction({
      title: t('deleteBookTitle', { name: book.name }),
      message: t('deleteBookBody'),
      confirmLabel: t('delete'),
      danger: true,
      requireText: book.name,
    });
    if (!ok) return;
    await mutate(deleteBook, book.id);
    await saveSettings({ activeBookId: books.find((b) => b.id !== book.id)?.id ?? null });
    goBack();
    showToast(t('deleted'));
  };

  return (
    <Screen scroll header={<Header title={t(book ? 'businessProfile' : 'newBook')} />} footer={<Button label={t('save')} onPress={save} />}>
      <Field label={t('bookName')} icon={Store} value={values.name} onChangeText={set('name')} error={errors.name} autoFocus={!book} maxLength={60} />
      <Field label={t('phone')} hint={t('optional')} icon={Phone} value={values.phone} onChangeText={set('phone')} keyboardType="phone-pad" maxLength={18} />
      <Field label={t('address')} hint={t('optional')} icon={MapPin} value={values.address} onChangeText={set('address')} maxLength={120} />
      <Field
        label={t('upiLabel')}
        hint={t('optional')}
        icon={AtSign}
        placeholder="name@bank"
        value={values.upi_vpa}
        onChangeText={set('upi_vpa')}
        error={errors.upi_vpa}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        maxLength={100}
      />
      {book && books.length > 1 ? <Button label={t('deleteBook')} icon={Trash2} tone="danger" onPress={remove} /> : null}
    </Screen>
  );
}
