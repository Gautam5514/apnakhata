import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowDownUp, BellRing, CalendarClock, ChevronRight, FileText, IndianRupee, MessageCircle, MessageSquare, Phone } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useMutation, useQuery } from '../../../db/client';
import { clearDueDate, getParty, listTxns, setDueDate } from '../../../db/repos';
import { GAVE, withRunningBalance } from '../../../domain/balance';
import { addDays, formatDate, formatTime, friendlyDate, toISODate } from '../../../domain/dates';
import { formatINR } from '../../../domain/money';
import { dueInfo } from '../../../features/due';
import { buildReminderText } from '../../../features/reminderText';
import { useBook } from '../../../features/useBook';
import { useT } from '../../../i18n';
import { attachmentUri } from '../../../services/attachments';
import { callNumber, openSms } from '../../../services/messaging';
import { showToast } from '../../../store/ui';
import { Avatar } from '../../../ui/Avatar';
import { Button, Card, IconButton, Tap } from '../../../ui/controls';
import { DateSheet } from '../../../ui/DateSheet';
import { EmptyState } from '../../../ui/EmptyState';
import { Money, balanceTone } from '../../../ui/Money';
import { Header, Screen } from '../../../ui/Screen';
import { Sheet, afterSheetCloses } from '../../../ui/Sheet';
import { T } from '../../../ui/Text';
import { elevation, radius, sizes, space, useTheme } from '../../../ui/theme';

function Action({ icon: Icon, label, onPress, disabled }) {
  const { c } = useTheme();
  return (
    <Tap onPress={onPress} disabled={disabled} accessibilityLabel={label} style={styles.action}>
      <View style={[styles.actionIcon, { borderColor: c.primary }]}>
        <Icon size={18} color={c.primary} />
      </View>
      <T variant="caption" color="text2" center numberOfLines={1}>
        {label}
      </T>
    </Tap>
  );
}

function AmountCell({ txn, direction, tinted }) {
  const { c } = useTheme();
  return (
    <View style={[styles.cell, tinted && { backgroundColor: c.gaveContainer }]}>
      {txn.direction === direction ? (
        <Money paise={txn.amount_paise} color={direction === GAVE ? 'gave' : 'got'} style={{ maxWidth: '100%' }} />
      ) : null}
    </View>
  );
}

function EntryRow({ txn, t, lang }) {
  const { c } = useTheme();
  const tone = balanceTone(txn.running_paise);
  const label = `${t(txn.direction === GAVE ? 'gave' : 'got')} ${formatINR(txn.amount_paise)}`;
  return (
    <Tap
      scale={0.99}
      accessibilityLabel={[label, txn.note].filter(Boolean).join(', ')}
      onPress={() => router.push(`/entry/${txn.id}`)}
      style={[styles.entry, { backgroundColor: c.surface }, elevation(c, 1)]}
    >
      <View style={styles.entryInfo}>
        <T variant="caption" color="text2">
          {`${formatDate(txn.entry_date, lang)} • ${formatTime(txn.created_at)}`}
          {txn.version > 1 ? ` · ${t('edited')}` : ''}
        </T>
        <View
          style={[styles.balanceChip, { backgroundColor: c[tone.soft] }]}
          accessible
          accessibilityLabel={t('balanceWords', { amount: formatINR(Math.abs(txn.running_paise)), state: t(tone.labelKey) })}
        >
          <T variant="caption" color={tone.color} numberOfLines={1}>
            {t('balShort', { amount: formatINR(Math.abs(txn.running_paise)) })}
          </T>
        </View>
        {txn.is_opening || txn.note ? (
          <T variant="bodyS" numberOfLines={2}>
            {txn.note || t('openingEntry')}
          </T>
        ) : null}
        {txn.attachment_path ? (
          <Image source={{ uri: attachmentUri(txn.attachment_path) }} style={styles.thumb} contentFit="cover" />
        ) : null}
      </View>
      <AmountCell txn={txn} direction="GAVE" tinted />
      <AmountCell txn={txn} direction="GOT" />
    </Tap>
  );
}

export default function Ledger() {
  const { id } = useLocalSearchParams();
  const { c } = useTheme();
  const { t, lang } = useT();
  const insets = useSafeAreaInsets();
  const mutate = useMutation();
  const { books } = useBook();
  const [newestFirst, setNewestFirst] = useState(true);
  const [dueSheet, setDueSheet] = useState(false);
  const [calendar, setCalendar] = useState(false);

  const { data: party, loading } = useQuery((db) => getParty(db, id), [id], null);
  const { data: txns, loading: loadingTxns } = useQuery((db) => listTxns(db, id), [id], []);

  const rows = useMemo(() => {
    const ordered = withRunningBalance(txns);
    if (!newestFirst) ordered.reverse();
    const out = [];
    let last = null;
    for (const txn of ordered) {
      if (txn.entry_date !== last) out.push({ key: `d-${txn.entry_date}`, date: txn.entry_date });
      last = txn.entry_date;
      out.push({ key: txn.id, txn });
    }
    return out;
  }, [txns, newestFirst]);

  if (!party) {
    return (
      <Screen header={<Header title="" />}>
        {loading ? null : <EmptyState kind="search" title={t('nothingDeleted')} />}
      </Screen>
    );
  }

  const book = books.find((b) => b.id === party.business_id);
  const tone = balanceTone(party.balance_paise);
  const isSupplier = party.kind === 'SUPPLIER';
  const info = dueInfo(party, t, lang);
  const owes = party.balance_paise > 0;
  const dueTitle = t(owes ? 'setDueDate' : 'setPayDate');
  const autoLabel = party.remind_every === null || party.remind_every === undefined
    ? t('autoReminderSet')
    : t('autoReminderOn', { every: t(`every_${party.remind_every}`), date: formatDate(party.remind_from, lang, { year: false }) });
  const words = { today: t('today'), yesterday: t('yesterday'), tomorrow: t('tomorrow') };
  const openSettings = () => router.push(`/party/${party.id}/settings`);
  const addEntry = (direction) => router.push({ pathname: '/entry/new', params: { partyId: party.id, direction } });

  const chooseDue = async (date) => {
    setDueSheet(false);
    if (!date) {
      await mutate(clearDueDate, party.id);
      return;
    }
    await mutate(setDueDate, { bookId: party.business_id, partyId: party.id, dueDate: date });
    showToast(t('dueSaved'));
  };

  const sendSms = async () => {
    if (!party.phone) return openSettings();
    try {
      await openSms(party.phone, buildReminderText({ party, book }));
    } catch {
      showToast(t('openFailed'), { tone: 'error' });
    }
    return null;
  };

  return (
    <Screen
      header={
        <Header
          title={party.name}
          badge={t(isSupplier ? 'supplier' : 'customer')}
          subtitle={t('viewSettings')}
          onTitlePress={openSettings}
          left={<Avatar name={party.name} size={40} inverted />}
          right={party.phone ? <IconButton icon={Phone} label={t('call')} onPress={() => callNumber(party.phone)} /> : null}
        />
      }
    >
      <FlatList
        data={rows}
        keyExtractor={(row) => row.key}
        contentContainerStyle={{ paddingBottom: space.xxl }}
        ListHeaderComponent={
          <View>
            <View>
              <View style={[styles.band, { backgroundColor: c.header }]} />
              <Card style={[styles.balanceCard, elevation(c, 2)]}>
                <View style={styles.balance}>
                  <T variant="titleM" style={{ flex: 1 }}>
                    {party.balance_paise === 0 && txns.length ? t('allSettled', { name: party.name }) : t(tone.labelKey)}
                  </T>
                  <Money paise={party.balance_paise} variant="headline" color={tone.color} style={{ maxWidth: '60%' }} />
                </View>
                {party.balance_paise !== 0 ? (
                  <Tap onPress={() => setDueSheet(true)} scale={0.995} style={[styles.dueRow, { borderTopColor: c.divider }]}>
                    <CalendarClock size={20} color={c.primary} />
                    <T variant="bodyS" color={info?.color || 'text'} style={{ flex: 1 }}>
                      {info?.text || dueTitle}
                    </T>
                    <T variant="caption" color="primary" weight={700} style={styles.caps}>
                      {t(party.due_date ? 'changeDate' : 'setDate')}
                    </T>
                  </Tap>
                ) : null}
                {owes ? (
                  <Tap
                    onPress={() => router.push(`/party/${party.id}/auto`)}
                    scale={0.995}
                    style={[styles.dueRow, { borderTopColor: c.divider }]}
                  >
                    <BellRing size={20} color={c.primary} />
                    <T variant="bodyS" style={{ flex: 1 }}>
                      {autoLabel}
                    </T>
                    <ChevronRight size={18} color={c.primary} />
                  </Tap>
                ) : null}
              </Card>
            </View>
            <View style={[styles.actions, { backgroundColor: c.surface, borderColor: c.divider }]}>
              <Action icon={FileText} label={t('report')} onPress={() => router.push(`/report?partyId=${party.id}`)} />
              <Action icon={IndianRupee} label={t('payment')} onPress={() => router.push(`/party/${party.id}/qr`)} />
              <Action icon={MessageCircle} label={t('reminder')} disabled={!owes} onPress={() => router.push(`/party/${party.id}/remind`)} />
              <Action icon={MessageSquare} label={t('sms')} disabled={!owes} onPress={sendSms} />
            </View>
            {txns.length ? (
              <View style={styles.columns}>
                <Tap
                  onPress={() => setNewestFirst((v) => !v)}
                  accessibilityLabel={t(newestFirst ? 'newestFirst' : 'oldestFirst')}
                  style={styles.sort}
                  hitSlop={8}
                >
                  <T variant="caption" color="text3" numberOfLines={1} style={styles.caps}>
                    {t('entries')}
                  </T>
                  <ArrowDownUp size={13} color={c.text3} />
                </Tap>
                <T variant="caption" color="text3" center style={[styles.columnHead, styles.caps]}>
                  {t(isSupplier ? 'payment' : 'gaveShort')}
                </T>
                <T variant="caption" color="text3" center style={[styles.columnHead, styles.caps]}>
                  {t(isSupplier ? 'purchase' : 'gotShort')}
                </T>
              </View>
            ) : null}
          </View>
        }
        renderItem={({ item }) =>
          item.date ? (
            <View style={[styles.datePill, { backgroundColor: c.surface, borderColor: c.divider }]}>
              <T variant="caption" color="text2">
                {[formatDate(item.date, lang), [words.today, words.yesterday].includes(friendlyDate(item.date, lang, words)) ? friendlyDate(item.date, lang, words) : null]
                  .filter(Boolean)
                  .join(' • ')}
              </T>
            </View>
          ) : (
            <EntryRow txn={item.txn} t={t} lang={lang} />
          )
        }
        ListEmptyComponent={loadingTxns ? null : <EmptyState title={t('emptyLedgerTitle')} body={t('emptyLedgerBody')} />}
      />

      <View style={[styles.footer, { backgroundColor: c.surface, borderTopColor: c.divider, paddingBottom: insets.bottom + space.md }]}>
        <Button
          tone="gave"
          caps
          height={sizes.moneyButton}
          style={{ flex: 1 }}
          label={isSupplier ? `${t('payment')} ₹` : `${t('gave')} ₹`}
          onPress={() => addEntry('GAVE')}
        />
        <Button
          tone="got"
          caps
          height={sizes.moneyButton}
          style={{ flex: 1 }}
          label={isSupplier ? `${t('purchase')} ₹` : `${t('got')} ₹`}
          onPress={() => addEntry('GOT')}
        />
      </View>

      <Sheet visible={dueSheet} onClose={() => setDueSheet(false)} title={dueTitle}>
        <Button label={t('nextWeek')} tone="soft" onPress={() => chooseDue(addDays(toISODate(), 7))} />
        <Button label={t('nextMonth')} tone="soft" onPress={() => chooseDue(addDays(toISODate(), 30))} />
        <Button
          label={t('pickDate')}
          tone="outline"
          onPress={async () => {
            setDueSheet(false);
            await afterSheetCloses();
            setCalendar(true);
          }}
        />
        {party.due_date ? <Button label={t('clearDate')} tone="ghost" onPress={() => chooseDue(null)} /> : null}
        <T variant="caption" color="text3" center>
          {t(owes ? 'dueNotify' : 'payNotify', { name: party.name })}
        </T>
      </Sheet>
      <DateSheet
        visible={calendar}
        onClose={() => setCalendar(false)}
        value={party.due_date || toISODate()}
        min={toISODate()}
        onChange={chooseDue}
        title={dueTitle}
      />
    </Screen>
  );
}

const COLUMN = 92;

const styles = StyleSheet.create({
  caps: { textTransform: 'uppercase' },
  band: { position: 'absolute', left: 0, right: 0, top: 0, height: 44 },
  balanceCard: { marginHorizontal: space.md, marginTop: space.xs, marginBottom: space.md },
  balance: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg },
  dueRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 52, paddingHorizontal: space.lg, borderTopWidth: StyleSheet.hairlineWidth },
  actions: { flexDirection: 'row', paddingVertical: space.sm, borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth },
  action: { flex: 1, alignItems: 'center', gap: space.xs, paddingVertical: space.xs, minHeight: sizes.target },
  actionIcon: { width: 32, height: 32, borderRadius: radius.md, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  columns: { flexDirection: 'row', alignItems: 'center', paddingTop: space.md, paddingHorizontal: space.md },
  sort: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.xs, minHeight: 32, paddingHorizontal: space.sm },
  columnHead: { width: COLUMN },
  datePill: { alignSelf: 'center', paddingHorizontal: space.md, paddingVertical: space.xxs, borderRadius: radius.xs, borderWidth: StyleSheet.hairlineWidth, marginVertical: space.sm },
  entry: { flexDirection: 'row', minHeight: sizes.row, borderRadius: radius.sm, overflow: 'hidden', marginHorizontal: space.md, marginBottom: space.sm },
  entryInfo: { flex: 1, minWidth: 0, padding: space.sm + 2, gap: space.xs },
  cell: { width: COLUMN, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.xs },
  thumb: { width: 44, height: 44, borderRadius: radius.xs },
  balanceChip: { alignSelf: 'flex-start', maxWidth: '100%', paddingHorizontal: space.sm, borderRadius: radius.xs },
  footer: { flexDirection: 'row', gap: space.md, padding: space.md, borderTopWidth: StyleSheet.hairlineWidth },
});
