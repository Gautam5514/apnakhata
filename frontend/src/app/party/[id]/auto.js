import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { BellOff, Calendar, Cloud, Send, TriangleAlert } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { useMutation, useQuery } from '../../../db/client';
import { getParty, setAutoReminder } from '../../../db/repos';
import { addDays, formatDate, toISODate } from '../../../domain/dates';
import { isEmail, normalisePhone } from '../../../domain/links';
import { reminderMessage } from '../../../domain/reminderMessage';
import { authed, syncNow } from '../../../features/sync';
import { useBook } from '../../../features/useBook';
import { useT } from '../../../i18n';
import { useSettings } from '../../../store/settings';
import { showToast } from '../../../store/ui';
import { Button, Card, Chip, ListRow, Segmented } from '../../../ui/controls';
import { DateSheet } from '../../../ui/DateSheet';
import { Header, Screen, goBack } from '../../../ui/Screen';
import { T } from '../../../ui/Text';
import { radius, space, useTheme } from '../../../ui/theme';

const FREQUENCIES = [0, 3, 7, 30];

export default function AutoReminder() {
  const { id } = useLocalSearchParams();
  const { t } = useT();
  const { data: party } = useQuery((db) => getParty(db, id), [id], null);
  if (!party) return <Screen header={<Header title={t('autoReminder')} />} />;
  return <Form party={party} />;
}

function Warning({ text, action, onPress }) {
  const { c } = useTheme();
  return (
    <Card raised={false} style={{ padding: space.lg, gap: space.sm }}>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <TriangleAlert size={20} color={c.accent} />
        <T variant="bodyS" style={{ flex: 1 }}>
          {text}
        </T>
      </View>
      {action ? <Button label={action} tone="soft" height={44} onPress={onPress} /> : null}
    </Card>
  );
}

/** Rule for messages the server sends to someone who owes you money. */
function Form({ party }) {
  const { c } = useTheme();
  const { t, lang } = useT();
  const db = useSQLiteContext();
  const mutate = useMutation();
  const { books } = useBook();
  const signedIn = useSettings((s) => Boolean(s.account));
  const on = party.remind_every !== null && party.remind_every !== undefined;
  const [via, setVia] = useState(party.remind_via || (party.phone ? 'SMS' : 'EMAIL'));
  const [every, setEvery] = useState(on ? party.remind_every : 7);
  const [from, setFrom] = useState(party.remind_from || addDays(toISODate(), 1));
  const [calendar, setCalendar] = useState(false);
  const [server, setServer] = useState(null);
  const [busy, setBusy] = useState(false);

  const needsPhone = via !== 'EMAIL' && !normalisePhone(party.phone);
  const needsEmail = via !== 'SMS' && !isEmail(party.email);
  const book = books.find((b) => b.id === party.business_id);
  const path = `/v1/books/${party.business_id}/parties/${party.id}`;
  const phone = useSettings((s) => s.account?.phone);
  const preview = reminderMessage(party.reminder_lang || lang, {
    name: party.name, from: book?.name || '', paise: party.balance_paise, phone, stop: phone ? t('stopLink') : undefined,
  });

  const refresh = async () => {
    await syncNow(db);
    return authed(db, `${path}/reminders`);
  };
  useEffect(() => {
    if (!signedIn) return undefined;
    let live = true;
    refresh().then(
      (data) => live && setServer(data),
      () => live && setServer({ unreachable: true }),
    );
    return () => {
      live = false;
    };
    // Reload only when the account or the person changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signedIn, party.id]);

  const save = async () => {
    await mutate(setAutoReminder, party.id, { every, from, via, lang: party.reminder_lang || lang });
    showToast(t('autoSaved'));
    goBack();
  };

  const sendNow = async () => {
    setBusy(true);
    try {
      await syncNow(db);
      const channels = via === 'BOTH' ? ['SMS', 'EMAIL'] : [via];
      for (const channel of channels) await authed(db, `${path}/remind`, { method: 'POST', body: { channel } });
      showToast(t('sentNow'));
      setServer(await authed(db, `${path}/reminders`));
    } catch (error) {
      console.warn(error);
      const key = { offline: 'errOffline', reminder_limit: 'errReminderLimit', channel_off: 'errChannelOff', opted_out: 'optedOut' }[error.code];
      showToast(t(key || 'somethingWrong'), { tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const testMode = server?.channels && (via === 'BOTH' ? ['SMS', 'EMAIL'] : [via]).some((ch) => server.channels[ch]?.test);

  return (
    <Screen
      scroll
      header={<Header title={t('autoReminder')} subtitle={party.name} />}
      footer={
        <View style={{ gap: space.sm }}>
          <Button label={t(on ? 'updateReminder' : 'startReminder')} onPress={save} disabled={needsPhone || needsEmail || party.balance_paise <= 0} />
          {on ? (
            <Button
              label={t('stopReminder')}
              icon={BellOff}
              tone="danger"
              height={46}
              onPress={async () => {
                await mutate(setAutoReminder, party.id, null);
                goBack();
              }}
            />
          ) : null}
        </View>
      }
    >
      <T variant="caption" color="text2">
        {t('sendBy')}
      </T>
      <Segmented
        value={via}
        onChange={setVia}
        options={[
          { value: 'SMS', label: t('sms') },
          { value: 'EMAIL', label: t('email') },
          { value: 'BOTH', label: t('both') },
        ]}
      />
      {needsPhone || needsEmail ? (
        <Warning
          text={t(needsPhone ? 'needPhone' : 'needEmail', { name: party.name })}
          action={t('addDetails')}
          onPress={() => router.push(`/party/${party.id}/settings`)}
        />
      ) : null}
      <T variant="caption" color="text2">
        {t('howOften')}
      </T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {FREQUENCIES.map((value) => (
          <Chip key={value} label={t(`every_${value}`)} selected={every === value} onPress={() => setEvery(value)} />
        ))}
      </View>
      <Button label={t('startsOn', { date: formatDate(from, lang) })} icon={Calendar} tone="outline" onPress={() => setCalendar(true)} />
      <T variant="caption" color="text2">
        {t('reminderPreview')}
      </T>
      <View style={{ padding: space.lg, borderRadius: radius.md, borderTopLeftRadius: 4, backgroundColor: c.gotContainer }}>
        <T selectable>{preview}</T>
      </View>
      <T variant="bodyS" color="text2">
        {t('autoRules')}
      </T>

      {!signedIn ? <Warning text={t('autoNeedsLogin')} action={t('signIn')} onPress={() => router.push('/account')} /> : null}
      {server?.unreachable ? <Warning text={t('errOffline')} /> : null}
      {server && !server.unreachable && !server.automatic ? <Warning text={t('serverAutoOff')} /> : null}
      {testMode ? <Warning text={t('serverTestMode')} /> : null}
      {server?.optedOut?.length ? <Warning text={t('optedOut')} /> : null}
      {signedIn ? <Button label={t('sendNow')} icon={Send} tone="soft" disabled={busy || needsPhone || needsEmail || party.balance_paise <= 0} onPress={sendNow} /> : null}
      {server?.history?.length ? (
        <Card raised={false}>
          {server.history.map((item, index) => (
            <ListRow
              key={`${item.sent_on}-${item.channel}`}
              icon={Cloud}
              title={`${formatDate(item.sent_on, lang)} · ${t(item.channel === 'SMS' ? 'sms' : 'email')}`}
              subtitle={t(`send_${item.status}`)}
              last={index === server.history.length - 1}
            />
          ))}
        </Card>
      ) : null}
      <DateSheet visible={calendar} onClose={() => setCalendar(false)} value={from} min={toISODate()} onChange={setFrom} title={t('startsOn', { date: '' })} />
    </Screen>
  );
}
