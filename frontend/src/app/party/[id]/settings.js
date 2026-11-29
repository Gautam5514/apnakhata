import { router, useLocalSearchParams } from 'expo-router';
import { Archive, ArchiveRestore, FolderInput, Store, Trash2 } from 'lucide-react-native';
import { useState } from 'react';

import { useMutation, useQuery } from '../../../db/client';
import { deleteParty, getParty, moveParty, restoreParty, setArchived, updateParty } from '../../../db/repos';
import { isEmail } from '../../../domain/links';
import { formatINR } from '../../../domain/money';
import { PartyFields } from '../../../features/PartyFields';
import { useBook } from '../../../features/useBook';
import { LANGUAGES, useT } from '../../../i18n';
import { useSaveSettings } from '../../../store/settings';
import { confirmAction, showToast } from '../../../store/ui';
import { Button, Card, ListRow, Segmented } from '../../../ui/controls';
import { balanceTone } from '../../../ui/Money';
import { Header, Screen, goBack } from '../../../ui/Screen';
import { Sheet } from '../../../ui/Sheet';
import { T } from '../../../ui/Text';

export default function PartySettings() {
  const { id } = useLocalSearchParams();
  const { data: party } = useQuery((db) => getParty(db, id), [id], null);
  const { t } = useT();
  if (!party) return <Screen header={<Header title={t('settings')} />} />;
  return <Form party={party} />;
}

function Form({ party }) {
  const { t } = useT();
  const mutate = useMutation();
  const saveSettings = useSaveSettings();
  const { books } = useBook();
  const [values, setValues] = useState({
    kind: party.kind,
    name: party.name,
    phone: party.phone || '',
    email: party.email || '',
    address: party.address || '',
  });
  const [reminderLang, setReminderLang] = useState(party.reminder_lang || '');
  const [error, setError] = useState('');
  const [moving, setMoving] = useState(false);
  const otherBooks = books.filter((b) => b.id !== party.business_id);

  const save = async () => {
    if (!values.name.trim()) {
      setError(t('nameRequired'));
      return;
    }
    if (values.email.trim() && !isEmail(values.email)) {
      setError('');
      showToast(t('emailInvalid'), { tone: 'error' });
      return;
    }
    await mutate(updateParty, party.id, { ...values, reminder_lang: reminderLang });
    goBack();
    showToast(t('saved'));
  };

  const archive = async () => {
    if (party.balance_paise !== 0) {
      showToast(t('archiveOnlySettled'), { tone: 'error' });
      return;
    }
    const wasArchived = Boolean(party.archived_at);
    await mutate(setArchived, party.id, !wasArchived);
    showToast(t(wasArchived ? 'saved' : 'archived'));
    router.dismissTo('/');
  };

  const move = async (book) => {
    setMoving(false);
    await mutate(moveParty, party.id, book.id);
    await saveSettings({ activeBookId: book.id });
    showToast(t('moved', { book: book.name }));
    goBack();
  };

  const remove = async () => {
    const tone = balanceTone(party.balance_paise);
    const ok = await confirmAction({
      title: t('deletePartyTitle', { name: party.name }),
      message: t('deletePartyBody', { balance: `${formatINR(Math.abs(party.balance_paise))} ${t(tone.labelKey)}` }),
      confirmLabel: t('delete'),
      danger: true,
    });
    if (!ok) return;
    await mutate(deleteParty, party.id);
    router.dismissTo('/');
    showToast(t('deleted'), { actionLabel: t('undo'), onAction: () => mutate(restoreParty, party.id) });
  };

  return (
    <Screen scroll header={<Header title={t('editDetails')} subtitle={party.name} />} footer={<Button label={t('save')} onPress={save} />}>
      <PartyFields
        values={values}
        set={(patch) => {
          setValues((v) => ({ ...v, ...patch }));
          setError('');
        }}
        nameError={error}
      />
      <T variant="caption" color="text2">
        {t('reminderLanguage')}
      </T>
      <Segmented
        value={reminderLang}
        onChange={setReminderLang}
        options={[{ value: '', label: t('sameAsApp') }, ...LANGUAGES.map((l) => ({ value: l.code, label: l.label }))]}
      />
      <Card raised={false}>
        {otherBooks.length ? <ListRow icon={FolderInput} title={t('moveToBook')} onPress={() => setMoving(true)} /> : null}
        <ListRow
          icon={party.archived_at ? ArchiveRestore : Archive}
          title={t(party.archived_at ? 'unarchive' : 'archive')}
          subtitle={party.balance_paise !== 0 ? t('archiveOnlySettled') : null}
          onPress={archive}
        />
        <ListRow icon={Trash2} title={t('deleteParty')} danger onPress={remove} last />
      </Card>

      <Sheet visible={moving} onClose={() => setMoving(false)} title={t('moveToBook')}>
        <T color="text2">{t('moveBody', { name: party.name })}</T>
        <Card raised={false}>
          {otherBooks.map((book, index) => (
            <ListRow key={book.id} icon={Store} title={book.name} onPress={() => move(book)} last={index === otherBooks.length - 1} />
          ))}
        </Card>
      </Sheet>
    </Screen>
  );
}
