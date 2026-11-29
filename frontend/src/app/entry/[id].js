import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowDown, ArrowUp, Pencil, Share2, Trash2 } from 'lucide-react-native';
import { View } from 'react-native';

import { useMutation, useQuery } from '../../db/client';
import { deleteTxn, getTxn, history, listTxns, restoreTxn } from '../../db/repos';
import { withRunningBalance } from '../../domain/balance';
import { formatDate, formatTime, toISODate } from '../../domain/dates';
import { formatINR } from '../../domain/money';
import { useT } from '../../i18n';
import { attachmentUri } from '../../services/attachments';
import { haptics } from '../../services/haptics';
import { shareMessage } from '../../services/share';
import { confirmAction, showToast } from '../../store/ui';
import { Button, Card, ListRow } from '../../ui/controls';
import { Money, balanceTone } from '../../ui/Money';
import { Header, Screen, goBack } from '../../ui/Screen';
import { T } from '../../ui/Text';
import { radius, space, useTheme } from '../../ui/theme';

/** "₹250 → ₹300 · 3 Nov → 4 Nov" for one audit row. */
function describeChange(row, t, lang) {
  const after = JSON.parse(row.after_json || '{}');
  if (!row.before_json) return formatINR(after.amount_paise || 0);
  const before = JSON.parse(row.before_json);
  const parts = [];
  if (before.amount_paise !== after.amount_paise) parts.push(`${formatINR(before.amount_paise)} → ${formatINR(after.amount_paise)}`);
  if (before.direction !== after.direction) {
    parts.push(`${t(before.direction === 'GAVE' ? 'gaveShort' : 'gotShort')} → ${t(after.direction === 'GAVE' ? 'gaveShort' : 'gotShort')}`);
  }
  if (before.entry_date !== after.entry_date) parts.push(`${formatDate(before.entry_date, lang)} → ${formatDate(after.entry_date, lang)}`);
  if ((before.note || '') !== (after.note || '')) parts.push(`${t('note')}: ${after.note || '—'}`);
  if (before.attachment_path !== after.attachment_path) parts.push(t('photo'));
  return parts.join(' · ');
}

export default function EntryDetail() {
  const { id } = useLocalSearchParams();
  const { c } = useTheme();
  const { t, lang } = useT();
  const mutate = useMutation();
  const { data: txn } = useQuery((db) => getTxn(db, id), [id], null);
  const { data: log } = useQuery((db) => history(db, 'txn', id), [id], []);
  const { data: siblings } = useQuery(
    (db) => (txn ? listTxns(db, txn.party_id) : Promise.resolve([])),
    [txn?.party_id],
    [],
  );

  if (!txn || txn.deleted_at) return <Screen header={<Header title={t('entryDetail')} />} />;

  const gave = txn.direction === 'GAVE';
  const tone = gave ? 'gave' : 'got';
  const Arrow = gave ? ArrowUp : ArrowDown;
  const running = withRunningBalance(siblings).find((row) => row.id === txn.id)?.running_paise ?? 0;
  const after = balanceTone(running);

  const remove = async () => {
    const ok = await confirmAction({ title: t('deleteEntryTitle'), message: t('deleteEntryBody'), confirmLabel: t('delete'), danger: true });
    if (!ok) return;
    await mutate(deleteTxn, txn.id);
    haptics.warning();
    goBack();
    showToast(t('entryDeleted'), { actionLabel: t('undo'), onAction: () => mutate(restoreTxn, txn.id) });
  };

  const share = () =>
    shareMessage(
      [
        `${txn.party_name}: ${t(gave ? 'gaveShort' : 'gotShort')} ${formatINR(txn.amount_paise)}`,
        formatDate(txn.entry_date, lang),
        txn.note,
        t('balanceWords', { amount: formatINR(Math.abs(running)), state: t(after.labelKey) }),
      ]
        .filter(Boolean)
        .join('\n'),
    ).catch(() => {});

  return (
    <Screen
      scroll
      header={<Header title={t('entryDetail')} subtitle={txn.party_name} />}
      footer={
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <Button label={t('delete')} icon={Trash2} tone="danger" style={{ flex: 1 }} onPress={remove} />
          <Button label={t('share')} icon={Share2} tone="outline" style={{ flex: 1 }} onPress={share} />
          <Button
            label={t('edit')}
            icon={Pencil}
            style={{ flex: 1 }}
            onPress={() => router.push({ pathname: '/entry/new', params: { id: txn.id } })}
          />
        </View>
      }
    >
      <Card>
        <View style={{ alignItems: 'center', padding: space.xxl, gap: space.xs, backgroundColor: c[`${tone}Container`] }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
            <Arrow size={18} color={c[tone]} strokeWidth={3} />
            <T variant="label" color={tone}>
              {t(gave ? 'gave' : 'got')}
            </T>
          </View>
          <Money paise={txn.amount_paise} variant="amountXL" color={tone} />
          <T variant="bodyS" color="text2">
            {formatDate(txn.entry_date, lang)}
          </T>
        </View>
        <ListRow title={t('runningBalance')} subtitle={t(after.labelKey)} right={<Money paise={running} color={after.color} />} last={!txn.note} />
        {txn.note ? <ListRow title={txn.note} subtitle={t('note')} last /> : null}
      </Card>

      {txn.attachment_path ? (
        <Image source={{ uri: attachmentUri(txn.attachment_path) }} style={{ width: '100%', height: 280, borderRadius: radius.lg }} contentFit="contain" />
      ) : null}

      <T variant="label" color="text2">
        {t('history')}
      </T>
      <Card raised={false}>
        {log.map((row, index) => (
          <ListRow
            key={row.seq}
            title={`${t(`history${row.action}`)} · ${formatDate(toISODate(new Date(row.at)), lang)}, ${formatTime(row.at)}`}
            subtitle={describeChange(row, t, lang)}
            last={index === log.length - 1}
          />
        ))}
      </Card>
    </Screen>
  );
}
