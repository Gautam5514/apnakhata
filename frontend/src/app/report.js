import * as Clipboard from 'expo-clipboard';
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { FileSpreadsheet, FileText, Link2 } from 'lucide-react-native';
import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { useQuery } from '../db/client';
import { getParty, listParties, listReportRows, openingBalance } from '../db/repos';
import { dashboardTotals, sumByDirection } from '../domain/balance';
import { addDays, formatDate, startOfMonth, toISODate } from '../domain/dates';
import { ledgerCSV, statementHtml } from '../domain/export';
import { ActivityChart } from '../features/ActivityChart';
import { authed, syncNow } from '../features/sync';
import { useBook } from '../features/useBook';
import { useT } from '../i18n';
import { sharePdf, shareTextFile } from '../services/share';
import { useSettings } from '../store/settings';
import { showToast } from '../store/ui';
import { Avatar } from '../ui/Avatar';
import { Button, Card, Chip, ListRow, Segmented } from '../ui/controls';
import { DateSheet } from '../ui/DateSheet';
import { EmptyState } from '../ui/EmptyState';
import { Money, balanceTone } from '../ui/Money';
import { Header, Screen } from '../ui/Screen';
import { T } from '../ui/Text';
import { radius, space, useTheme } from '../ui/theme';

const RANGES = ['all', '7', '30', 'month', 'custom'];
const RANGE_KEYS = { all: 'rangeAll', 7: 'range7', 30: 'range30', month: 'rangeMonth', custom: 'rangeCustom' };

function Figure({ label, paise, color = 'text' }) {
  return (
    <View style={{ width: '50%', padding: space.md }}>
      <T variant="caption" color="text2">
        {label}
      </T>
      <Money paise={paise} variant="titleL" color={color} />
    </View>
  );
}

/** Statement for one party (?partyId) or the whole active book. */
export default function Report() {
  const { partyId } = useLocalSearchParams();
  const { c } = useTheme();
  const { t, lang } = useT();
  const { book: activeBook, books } = useBook();
  const today = toISODate();
  const db = useSQLiteContext();
  const signedIn = useSettings((s) => Boolean(s.account));
  const [range, setRange] = useState('all');
  const [custom, setCustom] = useState({ from: startOfMonth(today), to: today });
  const [picking, setPicking] = useState(null);
  const [direction, setDirection] = useState('ALL');

  const { data: party } = useQuery((db) => (partyId ? getParty(db, partyId) : Promise.resolve(null)), [partyId], null);
  const book = party ? books.find((b) => b.id === party.business_id) : activeBook;

  const from = { all: null, 7: addDays(today, -6), 30: addDays(today, -29), month: startOfMonth(today), custom: custom.from }[range];
  const to = range === 'custom' ? custom.to : null;
  const scope = { bookId: book?.id, partyId, from, to };
  const ready = Boolean(book);

  const { data, loading } = useQuery(
    async (db) =>
      ready ? { rows: await listReportRows(db, scope), opening: await openingBalance(db, scope) } : { rows: [], opening: 0 },
    [book?.id, partyId, from, to],
    { rows: [], opening: 0 },
  );
  const { data: parties } = useQuery(
    (db) => (!partyId && book ? listParties(db, book.id) : Promise.resolve([])),
    [book?.id, partyId],
    [],
  );

  const filtered = direction !== 'ALL';
  const rows = filtered ? data.rows.filter((r) => r.direction === direction) : data.rows;
  const opening = filtered ? 0 : data.opening;
  const totals = sumByDirection(rows);
  const closing = opening + totals.net;
  const tone = balanceTone(closing);
  const outstanding = dashboardTotals(parties);
  const topDues = parties.filter((p) => p.balance_paise > 0).sort((a, b) => b.balance_paise - a.balance_paise).slice(0, 5);

  const title = party ? `${t('statementTitle')} · ${party.name}` : `${t('bookReport')} · ${book?.name || ''}`;
  const period = from ? `${formatDate(from, lang)} – ${formatDate(to || today, lang)}` : t('rangeAll');
  const fileBase = `saakh-${party?.name || book?.name || 'report'}-${today}`;
  const labels = {
    date: t('date'), details: t('details'), note: t('note'), party: t('party'), gave: t('gave'), got: t('got'),
    balance: t('balance'), net: t('net'), opening: t('opening'), toCollect: t('toCollect'), toPay: t('toPay'), settled: t('settled'),
  };

  const run = async (task) => {
    try {
      await task();
    } catch (error) {
      console.error(error);
      showToast(t('exportFailed'), { tone: 'error' });
    }
  };

  const pdf = () =>
    run(() =>
      sharePdf(
        statementHtml({
          title, subtitle: period, business: book, rows, labels, lang, opening: partyId ? opening : 0, showParty: !partyId,
          filter: filtered ? t('onlyEntries', { kind: t(direction === 'GAVE' ? 'gaveShort' : 'gotShort') }) : '',
          generatedOn: t('generatedOn', { date: formatDate(today, lang) }),
        }),
        `${fileBase}.pdf`,
      ),
    );
  const shareLink = async () => {
    try {
      // The page is built from the server copy, so upload pending entries first.
      await syncNow(db);
      const { url } = await authed(db, `/v1/books/${book.id}/parties/${partyId}/share-links`, {
        method: 'POST',
        body: { days: 30, lang: party.reminder_lang || lang },
      });
      await Clipboard.setStringAsync(url);
      showToast(t('linkCopied'));
    } catch (error) {
      console.warn(error);
      showToast(t(error.code === 'offline' ? 'errOffline' : 'somethingWrong'), { tone: 'error' });
    }
  };
  const csv = () => run(() => shareTextFile(ledgerCSV(rows, labels), `${fileBase}.csv`, 'text/csv'));

  return (
    <Screen
      header={<Header title={t(party ? 'statementTitle' : 'reports')} subtitle={party?.name || book?.name} />}
      footer={
        <View style={{ gap: space.sm }}>
          {signedIn && party ? <Button label={t('copyLink')} icon={Link2} tone="outline" onPress={shareLink} /> : null}
          <View style={{ flexDirection: 'row', gap: space.md }}>
            <Button label={t('pdf')} icon={FileText} style={{ flex: 1 }} disabled={!rows.length} onPress={pdf} />
            <Button label={t('csv')} icon={FileSpreadsheet} tone="soft" style={{ flex: 1 }} disabled={!rows.length} onPress={csv} />
          </View>
        </View>
      }
    >
      <FlatList
        data={[...rows].reverse()}
        keyExtractor={(row) => row.id}
        contentContainerStyle={{ padding: space.lg }}
        ListHeaderComponent={
          <View style={{ gap: space.md, marginBottom: space.md }}>
            <View style={styles.chips}>
              {RANGES.map((key) => (
                <Chip key={key} label={t(RANGE_KEYS[key])} selected={range === key} onPress={() => setRange(key)} />
              ))}
            </View>
            {range === 'custom' ? (
              <View style={{ flexDirection: 'row', gap: space.sm }}>
                {['from', 'to'].map((edge) => (
                  <Button
                    key={edge}
                    tone="outline"
                    style={{ flex: 1 }}
                    height={48}
                    label={`${t(edge)}: ${formatDate(custom[edge], lang, { year: false })}`}
                    onPress={() => setPicking(edge)}
                  />
                ))}
              </View>
            ) : null}
            <Segmented
              value={direction}
              onChange={setDirection}
              options={[
                { value: 'ALL', label: t('allEntries') },
                { value: 'GAVE', label: t('gaveShort') },
                { value: 'GOT', label: t('gotShort') },
              ]}
            />
            <Card>
              {partyId ? (
                <View style={[styles.hero, { backgroundColor: c[tone.soft] }]}>
                  <T variant="label" color={tone.color}>
                    {filtered ? t('onlyEntries', { kind: t(direction === 'GAVE' ? 'gaveShort' : 'gotShort') }) : `${t('balance')} · ${t(tone.labelKey)}`}
                  </T>
                  <Money paise={closing} variant="amountXL" color={tone.color} />
                </View>
              ) : (
                <View style={{ flexDirection: 'row' }}>
                  {[['toCollect', 'gave', outstanding.toCollect], ['toPay', 'got', outstanding.toPay]].map(([key, color, paise]) => (
                    <View key={key} style={[styles.hero, { flex: 1, backgroundColor: c[`${color}Container`] }]}>
                      <T variant="label" color={color}>
                        {t(key)}
                      </T>
                      <Money paise={paise} variant="headline" color={color} />
                    </View>
                  ))}
                </View>
              )}
              <T variant="caption" color="text2" center style={{ paddingTop: space.sm }}>
                {`${period} · ${t('entryCount', { count: rows.length })}`}
              </T>
              <View style={styles.figures}>
                <Figure label={`↑ ${t('gave')}`} paise={totals.gave} color="gave" />
                <Figure label={`↓ ${t('got')}`} paise={totals.got} color="got" />
                {partyId && opening ? <Figure label={`${t('opening')} · ${t(balanceTone(opening).labelKey)}`} paise={opening} /> : null}
              </View>
            </Card>
            {filtered ? (
              <T variant="caption" color="text3">
                {t('filterNote')}
              </T>
            ) : null}
            {rows.length > 1 ? <ActivityChart rows={rows} /> : null}
            {topDues.length ? (
              <>
                <T variant="label" color="text2">
                  {t('topDues')}
                </T>
                <Card raised={false}>
                  {topDues.map((p, index) => (
                    <ListRow
                      key={p.id}
                      title={p.name}
                      right={<Money paise={p.balance_paise} color="gave" />}
                      onPress={() => router.push(`/party/${p.id}`)}
                      last={index === topDues.length - 1}
                    />
                  ))}
                </Card>
              </>
            ) : null}
            {rows.length ? (
              <T variant="label" color="text2">
                {t('entries')}
              </T>
            ) : null}
          </View>
        }
        renderItem={({ item }) => (
          <View style={[styles.row, { backgroundColor: c.surface, borderColor: c.divider }]}>
            {partyId ? null : <Avatar name={item.party_name} size={36} />}
            <View style={{ flex: 1, minWidth: 0 }}>
              <T variant="label" numberOfLines={1}>
                {partyId ? item.note || t(item.direction === 'GAVE' ? 'gave' : 'got') : item.party_name}
              </T>
              <T variant="caption" color="text3" numberOfLines={1}>
                {[formatDate(item.entry_date, lang), partyId ? null : item.note].filter(Boolean).join(' · ')}
              </T>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Money paise={item.amount_paise} color={item.direction === 'GAVE' ? 'gave' : 'got'} />
              <T variant="caption" color="text3">
                {item.direction === 'GAVE' ? `↑ ${t('gaveShort')}` : `↓ ${t('gotShort')}`}
              </T>
            </View>
          </View>
        )}
        ListEmptyComponent={loading ? null : <EmptyState kind="search" title={t('noReportRows')} />}
      />
      <DateSheet
        visible={Boolean(picking)}
        onClose={() => setPicking(null)}
        title={picking ? t(picking) : ''}
        value={picking ? custom[picking] : today}
        min={picking === 'to' ? custom.from : undefined}
        max={picking === 'from' ? custom.to : today}
        onChange={(iso) => setCustom((v) => ({ ...v, [picking]: iso }))}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  hero: { alignItems: 'center', padding: space.lg },
  figures: { flexDirection: 'row', flexWrap: 'wrap', padding: space.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, marginBottom: space.sm, borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth },
});
