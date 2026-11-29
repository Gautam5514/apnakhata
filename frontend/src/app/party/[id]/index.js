import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowDown, ArrowDownUp, ArrowUp, BellRing, CalendarClock, ChevronRight, FileText, MessageCircle, MessageSquare, Phone, QrCode, Settings } from 'lucide-react-native';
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
import { radius, sizes, space, useTheme } from '../../../ui/theme';

function Action({ icon: Icon, label, onPress, disabled }) {
  const { c } = useTheme();
  return (
    <Tap onPress={onPress} disabled={disabled} accessibilityLabel={label} style={styles.action}>
      <View style={[styles.actionIcon, { backgroundColor: c.primaryContainer }]}>
        <Icon size={22} color={c.onPrimaryContainer} />
      </View>
      <T variant="caption" color="text2" center numberOfLines={1}>
        {label}
      </T>
    </Tap>
  );
}

function AmountCell({ txn, direction }) {
  const { c } = useTheme();
  const active = txn.direction === direction;
  const gave = direction === GAVE;
  const Arrow = gave ? ArrowUp : ArrowDown;
  return (
    <View style={[styles.cell, active && { backgroundColor: gave ? c.gaveContainer : c.gotContainer }]}>
      {active ? (
        <>
          <Arrow size={14} color={gave ? c.gave : c.got} strokeWidth={3} />
          <Money paise={txn.amount_paise} color={gave ? 'gave' : 'got'} style={{ maxWidth: '100%' }} />
        </>
      ) : null}
    </View>
  );
}

function EntryRow({ txn, t }) {
  const { c } = useTheme();
  const tone = balanceTone(txn.running_paise);
  const label = `${t(txn.direction === GAVE ? 'gave' : 'got')} ${formatINR(txn.amount_paise)}`;
  return (
    <Tap
      scale={0.99}
      accessibilityLabel={[label, txn.note].filter(Boolean).join(', ')}
      onPress={() => router.push(`/entry/${txn.id}`)}
      style={[styles.entry, { backgroundColor: c.surface, borderColor: c.divider }]}
    >
      <View style={styles.entryInfo}>
        <T variant="caption" color="text3">
          {formatTime(txn.created_at)}
          {txn.version > 1 ? ` · ${t('edited')}` : ''}
        </T>
        {txn.is_opening || txn.note ? (
          <T variant="bodyS" numberOfLines={2}>
            {txn.note || t('openingEntry')}
          </T>
        ) : null}
        {txn.attachment_path ? (
          <Image source={{ uri: attachmentUri(txn.attachment_path) }} style={styles.thumb} contentFit="cover" />
        ) : null}
        <View style={[styles.balanceChip, { backgroundColor: c[tone.soft] }]}>
          <T variant="caption" color={tone.color} numberOfLines={2}>
            {t('balanceWords', { amount: formatINR(Math.abs(txn.running_paise)), state: t(tone.labelKey) })}
          </T>
        </View>
      </View>
      <AmountCell txn={txn} direction="GAVE" />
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
          subtitle={party.phone || party.email || t('settings')}
          onTitlePress={openSettings}
          left={<Avatar name={party.name} size={40} />}
          right={
            <>
              {party.phone ? <IconButton icon={Phone} label={t('call')} color="primary" onPress={() => callNumber(party.phone)} /> : null}
              <IconButton icon={Settings} label={t('settings')} onPress={openSettings} />
            </>
          }
        />
      }
    >
      <FlatList
        data={rows}
        keyExtractor={(row) => row.key}
        contentContainerStyle={{ padding: space.lg, paddingBottom: space.xxl }}
        ListHeaderComponent={
          <View style={{ gap: space.md }}>
            <Card>
              <View style={[styles.balance, { backgroundColor: c[tone.soft] }]}>
                <T variant="label" color={tone.color}>
                  {party.balance_paise === 0 && txns.length ? t('allSettled', { name: party.name }) : t(tone.labelKey)}
                </T>
                <Money paise={party.balance_paise} variant="amountXL" color={tone.color} />
              </View>
              {party.balance_paise !== 0 ? (
                <Tap onPress={() => setDueSheet(true)} scale={0.995} style={styles.dueRow}>
                  <CalendarClock size={20} color={c.primary} />
                  <T variant="label" color={info?.color || 'primary'} weight={500} style={{ flex: 1 }}>
                    {info?.text || dueTitle}
                  </T>
                  <ChevronRight size={18} color={c.text3} />
                </Tap>
              ) : null}
              {owes ? (
                <Tap
                  onPress={() => router.push(`/party/${party.id}/auto`)}
                  scale={0.995}
                  style={[styles.dueRow, { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.divider }]}
                >
                  <BellRing size={20} color={c.primary} />
                  <T variant="label" color="primary" weight={500} style={{ flex: 1 }}>
                    {autoLabel}
                  </T>
                  <ChevronRight size={18} color={c.text3} />
                </Tap>
              ) : null}
            </Card>
            <View style={styles.actions}>
              <Action icon={FileText} label={t('statement')} onPress={() => router.push(`/report?partyId=${party.id}`)} />
              <Action icon={QrCode} label={t('qr')} onPress={() => router.push(`/party/${party.id}/qr`)} />
              <Action icon={MessageCircle} label={t('remind')} disabled={!owes} onPress={() => router.push(`/party/${party.id}/remind`)} />
              <Action icon={MessageSquare} label={t('sms')} disabled={!owes} onPress={sendSms} />
            </View>
            {txns.length ? (
              <View style={styles.columns}>
                <Tap onPress={() => setNewestFirst((v) => !v)} style={[styles.entryInfo, styles.sort]} hitSlop={8}>
                  <ArrowDownUp size={14} color={c.text2} />
                  <T variant="caption" color="text2" numberOfLines={1}>
                    {t(newestFirst ? 'newestFirst' : 'oldestFirst')}
                  </T>
                </Tap>
                <T variant="caption" color="gave" center style={styles.columnHead}>
                  {t(isSupplier ? 'payment' : 'gaveShort')}
                </T>
                <T variant="caption" color="got" center style={styles.columnHead}>
                  {t(isSupplier ? 'purchase' : 'gotShort')}
                </T>
              </View>
            ) : null}
          </View>
        }
        renderItem={({ item }) =>
          item.date ? (
            <View style={[styles.datePill, { backgroundColor: c.surface2 }]}>
              <T variant="caption" color="text2">
                {friendlyDate(item.date, lang, words)}
              </T>
            </View>
          ) : (
            <EntryRow txn={item.txn} t={t} />
          )
        }
        ListEmptyComponent={loadingTxns ? null : <EmptyState title={t('emptyLedgerTitle')} body={t('emptyLedgerBody')} />}
      />

      <View style={[styles.footer, { backgroundColor: c.surface, borderTopColor: c.divider, paddingBottom: insets.bottom + space.md }]}>
        <Button
          tone="gave"
          icon={ArrowUp}
          height={sizes.moneyButton}
          style={{ flex: 1 }}
          label={isSupplier ? `${t('payment')} ₹` : `${t('gave')} ₹`}
          onPress={() => addEntry('GAVE')}
        />
        <Button
          tone="got"
          icon={ArrowDown}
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
  balance: { padding: space.xl, alignItems: 'center' },
  dueRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 52, paddingHorizontal: space.lg },
  actions: { flexDirection: 'row' },
  action: { flex: 1, alignItems: 'center', gap: space.xs, paddingVertical: space.xs },
  actionIcon: { width: 52, height: 52, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center' },
  columns: { flexDirection: 'row', alignItems: 'center', paddingTop: space.xs },
  sort: { flexDirection: 'row', alignItems: 'center', gap: space.xs, minHeight: 32 },
  columnHead: { width: COLUMN },
  datePill: { alignSelf: 'center', paddingHorizontal: space.md, paddingVertical: space.xxs, borderRadius: radius.full, marginVertical: space.sm },
  entry: { flexDirection: 'row', minHeight: sizes.row, borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden', marginBottom: space.sm },
  entryInfo: { flex: 1, minWidth: 0, padding: space.sm + 2, gap: space.xxs },
  cell: { width: COLUMN, alignItems: 'center', justifyContent: 'center', gap: space.xxs, paddingHorizontal: space.xs },
  thumb: { width: 44, height: 44, borderRadius: radius.xs },
  balanceChip: { alignSelf: 'flex-start', maxWidth: '100%', paddingHorizontal: space.sm, borderRadius: radius.xs },
  footer: { flexDirection: 'row', gap: space.md, padding: space.md, paddingHorizontal: space.lg, borderTopWidth: StyleSheet.hairlineWidth },
});
