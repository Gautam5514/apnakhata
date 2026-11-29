import * as Clipboard from 'expo-clipboard';
import { router, useLocalSearchParams } from 'expo-router';
import { Copy, MessageCircle, MessageSquare, Share2 } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { useMutation, useQuery } from '../../../db/client';
import { getParty, lastReminder, logReminder } from '../../../db/repos';
import { formatDate, toISODate } from '../../../domain/dates';
import { normalisePhone } from '../../../domain/links';
import { buildReminderText } from '../../../features/reminderText';
import { useBook } from '../../../features/useBook';
import { LANGUAGES, useT } from '../../../i18n';
import { openSms, openWhatsApp } from '../../../services/messaging';
import { shareMessage } from '../../../services/share';
import { showToast } from '../../../store/ui';
import { Button, Card, Segmented } from '../../../ui/controls';
import { EmptyState } from '../../../ui/EmptyState';
import { Header, Screen } from '../../../ui/Screen';
import { T } from '../../../ui/Text';
import { radius, space, useTheme } from '../../../ui/theme';

export default function Remind() {
  const { id } = useLocalSearchParams();
  const { c } = useTheme();
  const { t, lang } = useT();
  const mutate = useMutation();
  const { books } = useBook();
  const [chosen, setChosen] = useState(null);
  const { data: party } = useQuery((db) => getParty(db, id), [id], null);
  const { data: last } = useQuery((db) => lastReminder(db, id), [id], null);

  if (!party) return <Screen header={<Header title={t('sendReminder')} />} />;
  if (party.balance_paise <= 0) {
    return (
      <Screen header={<Header title={t('sendReminder')} subtitle={party.name} />}>
        <EmptyState kind="done" title={t('nothingPending')} />
      </Screen>
    );
  }

  const book = books.find((b) => b.id === party.business_id);
  const language = chosen || party.reminder_lang || lang;
  const message = buildReminderText({ party, book, language });
  const hasPhone = Boolean(normalisePhone(party.phone));

  const send = async (channel, open) => {
    try {
      await open();
      // Only the fact that it was opened is known; delivery never is.
      await mutate(logReminder, { bookId: party.business_id, partyId: party.id, channel });
    } catch (error) {
      console.error(error);
      showToast(t('openFailed'), { tone: 'error' });
    }
  };

  return (
    <Screen
      scroll
      header={<Header title={t('sendReminder')} subtitle={party.name} />}
      footer={
        <View style={{ gap: space.sm }}>
          {hasPhone ? (
            <Button label={t('whatsapp')} icon={MessageCircle} tone="got" onPress={() => send('WHATSAPP', () => openWhatsApp(party.phone, message))} />
          ) : (
            <Button label={t('addNumber')} onPress={() => router.push(`/party/${party.id}/settings`)} />
          )}
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            {hasPhone ? (
              <Button label={t('sms')} icon={MessageSquare} tone="soft" style={{ flex: 1 }} onPress={() => send('SMS', () => openSms(party.phone, message))} />
            ) : null}
            <Button label={t('otherApps')} icon={Share2} tone="outline" style={{ flex: 1 }} onPress={() => send('SHARE', () => shareMessage(message))} />
          </View>
        </View>
      }
    >
      <Segmented value={language} onChange={setChosen} options={LANGUAGES.map((l) => ({ value: l.code, label: l.label }))} />
      <T variant="caption" color="text2">
        {t('reminderPreview')}
      </T>
      <Card>
        <View style={{ margin: space.lg, padding: space.lg, borderRadius: radius.md, borderTopLeftRadius: 4, backgroundColor: c.gotContainer }}>
          <T selectable>{message}</T>
        </View>
        <Button
          label={t('copy')}
          icon={Copy}
          tone="ghost"
          onPress={async () => {
            await Clipboard.setStringAsync(message);
            showToast(t('copied'));
          }}
        />
      </Card>
      {hasPhone ? null : <T color="text2">{t('noPhone')}</T>}
      {last ? (
        <T variant="caption" color="text3" center>
          {t('lastReminder', { date: formatDate(toISODate(new Date(last.created_at)), lang) })}
        </T>
      ) : null}
    </Screen>
  );
}
