import { router } from 'expo-router';
import { ArrowDownLeft, Bell, Book, BookOpen, ChartColumn, ChevronDown, ChevronRight, Eye, EyeOff, FileText, ListFilter, Search, UserPlus, Users, X } from 'lucide-react-native';
import { memo, useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useQuery } from '../../db/client';
import { listParties } from '../../db/repos';
import { dashboardTotals, filterParties } from '../../domain/balance';
import { friendlyDate, toISODate } from '../../domain/dates';
import { BookSwitcher } from '../../features/BookSwitcher';
import { dueInfo } from '../../features/due';
import { useBook } from '../../features/useBook';
import { useT } from '../../i18n';
import { useSaveSettings, useSettings } from '../../store/settings';
import { Avatar } from '../../ui/Avatar';
import { Button, Card, Chip, Field, IconButton, OnHeader, Tap } from '../../ui/controls';
import { EmptyState } from '../../ui/EmptyState';
import { Money, balanceTone } from '../../ui/Money';
import { Sheet } from '../../ui/Sheet';
import { T } from '../../ui/Text';
import { elevation, radius, sizes, space, useTheme } from '../../ui/theme';

const SORT_KEYS = { recent: 'sortRecent', oldest: 'sortOldest', amount: 'sortAmount', name: 'sortName' };
const BALANCE_FILTERS = { get: 'toCollect', give: 'toPay', settled: 'settled' };
const KINDS = {
  CUSTOMER: { tab: 'customers', add: 'addCustomer', emptyTitle: 'emptyCustomersTitle', emptyBody: 'emptyCustomersBody' },
  SUPPLIER: { tab: 'suppliers', add: 'addSupplier', emptyTitle: 'emptySuppliersTitle', emptyBody: 'emptySuppliersBody' },
};

const PartyRow = memo(function PartyRow({ party, hidden, t, lang }) {
  const { c } = useTheme();
  const tone = balanceTone(party.balance_paise);
  const due = dueInfo(party, t, lang);
  const words = { today: t('today'), yesterday: t('yesterday'), tomorrow: t('tomorrow') };
  const activity = party.entry_count ? friendlyDate(toISODate(new Date(party.last_activity)), lang, words) : t('noEntryYet');
  const open = () => router.push(`/party/${party.id}`);
  const owes = party.balance_paise > 0;

  // Three sibling buttons: a "Remind" button must never sit inside the row button.
  return (
    <View style={[styles.row, { backgroundColor: c.surface, borderBottomColor: c.divider }]}>
      <Tap scale={0.995} onPress={open} style={styles.rowMain}>
        <Avatar name={party.name} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <T variant="titleM" weight={500} numberOfLines={1}>
            {party.name}
          </T>
          <T variant="caption" color={due?.color || 'text3'} numberOfLines={1}>
            {due?.text || activity}
          </T>
        </View>
      </Tap>
      <View style={[styles.amount, { backgroundColor: party.balance_paise ? c[tone.soft] : c.surface }]}>
        <Tap onPress={open} accessibilityLabel={`${party.name}, ${t(tone.labelKey)}`} style={styles.amountTap}>
          <Money paise={party.balance_paise} color={tone.color} hidden={hidden} />
          {owes ? null : (
            <T variant="caption" color="text3" numberOfLines={1}>
              {t(tone.labelKey)}
            </T>
          )}
        </Tap>
        {owes ? (
          <Tap onPress={() => router.push(`/party/${party.id}/remind`)} hitSlop={10} style={styles.remind}>
            <ArrowDownLeft size={14} color={c.primary} strokeWidth={2.5} />
            <T variant="caption" color="primary" weight={600} style={styles.caps}>
              {t('remind')}
            </T>
          </Tap>
        ) : null}
      </View>
    </View>
  );
});

function Total({ label, paise, color, hidden }) {
  return (
    <View style={styles.total}>
      <T variant="bodyS" color="text2" center numberOfLines={1}>
        {label}
      </T>
      <Money paise={paise} variant="titleL" color={color} hidden={hidden} />
    </View>
  );
}

function SummaryLink({ icon: Icon, label, onPress }) {
  const { c } = useTheme();
  return (
    <Tap onPress={onPress} accessibilityLabel={label} style={styles.link}>
      <Icon size={18} color={c.primary} />
      <T variant="caption" color="primary" weight={700} numberOfLines={1} style={[styles.caps, { flexShrink: 1 }]}>
        {label}
      </T>
      <ChevronRight size={16} color={c.primary} />
    </Tap>
  );
}

/** The ledger home: customers and suppliers, each with its own totals. */
export default function Khata() {
  const { c } = useTheme();
  const { t, lang } = useT();
  const insets = useSafeAreaInsets();
  const save = useSaveSettings();
  const hidden = useSettings((s) => s.hideAmounts);
  const { books, book } = useBook();
  const [kind, setKind] = useState('CUSTOMER');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [sort, setSort] = useState('recent');
  const [switching, setSwitching] = useState(false);
  const [filtering, setFiltering] = useState(false);

  const { data: parties, loading } = useQuery(
    (db) => (book ? listParties(db, book.id) : Promise.resolve([])),
    [book?.id],
    [],
  );
  const ofKind = useMemo(() => parties.filter((p) => p.kind === kind), [parties, kind]);
  const totals = useMemo(() => dashboardTotals(ofKind), [ofKind]);
  const visible = filterParties(ofKind, { query, filter, sort, today: toISODate() });
  const words = KINDS[kind];
  const addParty = (name) => router.push({ pathname: '/party/new', params: { kind, ...(name ? { name } : {}) } });

  const header = (
    <View>
      <OnHeader.Provider value>
        <View style={[styles.hero, { backgroundColor: c.header, paddingTop: insets.top + space.sm }]}>
          <View style={styles.topBar}>
            <Tap onPress={() => setSwitching(true)} style={styles.bookButton} accessibilityLabel={t('yourBooks')}>
              <Book size={22} color={c.onHero} />
              <T variant="titleM" color="onHero" numberOfLines={1} style={{ flexShrink: 1 }}>
                {book?.name || ' '}
              </T>
              <ChevronDown size={20} color={c.onHero} />
            </Tap>
            <IconButton icon={hidden ? EyeOff : Eye} label={t(hidden ? 'showAmounts' : 'hideAmounts')} onPress={() => save({ hideAmounts: !hidden })} />
            <IconButton icon={Bell} label={t('reminders')} onPress={() => router.push('/reminders')} />
          </View>
          <View style={styles.tabs} accessibilityRole="tablist">
            {Object.entries(KINDS).map(([value, item]) => (
              <Tap
                key={value}
                accessibilityRole="tab"
                accessibilityState={{ selected: kind === value }}
                accessibilityLabel={t(item.tab)}
                onPress={() => setKind(value)}
                style={[styles.tab, { borderBottomColor: kind === value ? c.accentFill : 'transparent' }]}
              >
                <T variant="label" color={kind === value ? 'onHero' : 'onHeroMuted'} style={styles.caps}>
                  {t(item.tab)}
                </T>
              </Tap>
            ))}
            <View style={{ flex: 1 }} />
            <Tap onPress={() => router.push('/account')} accessibilityLabel={t('staff')} style={styles.staff}>
              <Users size={16} color={c.onHero} />
              <T variant="caption" color="onHero" weight={600} style={styles.caps}>
                {t('staff')}
              </T>
              <ChevronRight size={16} color={c.onHero} />
            </Tap>
          </View>
        </View>
      </OnHeader.Provider>

      <View>
        <View style={[styles.band, { backgroundColor: c.header }]} />
        <Card style={[styles.summary, elevation(c, 2)]}>
          <View style={styles.totals}>
            <Total label={t('toCollect')} paise={totals.toCollect} color="gave" hidden={hidden} />
            <View style={{ width: 1, backgroundColor: c.divider }} />
            <Total label={t('toPay')} paise={totals.toPay} color="got" hidden={hidden} />
          </View>
          <View style={[styles.links, { backgroundColor: c.surface2 }]}>
            <SummaryLink icon={ChartColumn} label={t('viewReports')} onPress={() => router.push('/report')} />
            <SummaryLink icon={BookOpen} label={t('openCashbook')} onPress={() => router.push('/cashbook')} />
          </View>
        </Card>
      </View>

      <View style={[styles.tools, { backgroundColor: c.surface, borderBottomColor: c.divider }]}>
        <View style={styles.searchRow}>
          <Field
            compact
            icon={Search}
            placeholder={t('searchParties')}
            value={query}
            onChangeText={setQuery}
            style={{ flex: 1 }}
            right={query ? <IconButton icon={X} label="Clear search" size={18} onPress={() => setQuery('')} /> : null}
          />
          <IconButton icon={ListFilter} label={t('sortFilter')} color="primary" onPress={() => setFiltering(true)} />
          <IconButton icon={FileText} label={t('reports')} color="primary" onPress={() => router.push('/report')} />
        </View>
        <View style={styles.chips}>
          <Chip label={t('all')} selected={filter === 'all'} onPress={() => setFilter('all')} />
          <Chip label={t('due')} selected={filter === 'due'} onPress={() => setFilter('due')} />
          <Chip label={t('upcoming')} selected={filter === 'upcoming'} onPress={() => setFilter('upcoming')} />
          {BALANCE_FILTERS[filter] ? (
            <Chip label={t(BALANCE_FILTERS[filter])} selected onClear={() => setFilter('all')} clearIcon={X} />
          ) : null}
        </View>
      </View>
    </View>
  );

  let empty = null;
  if (!loading && book) {
    if (!ofKind.length) {
      empty = (
        <EmptyState
          title={t(words.emptyTitle)}
          body={t(words.emptyBody)}
          actionLabel={t(words.add)}
          onAction={() => addParty()}
        />
      );
    } else if (query.trim()) {
      empty = (
        <EmptyState
          kind="search"
          title={t('noMatch', { query: query.trim() })}
          actionLabel={t('addNamed', { name: query.trim() })}
          onAction={() => addParty(query.trim())}
        />
      );
    } else {
      empty = <EmptyState kind="done" title={t('noMatchFilter')} />;
    }
  }

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        data={visible}
        keyExtractor={(party) => party.id}
        renderItem={({ item }) => <PartyRow party={item} hidden={hidden} t={t} lang={lang} />}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        keyboardShouldPersistTaps="handled"
        // Room under the last row, so the floating button never covers an amount.
        contentContainerStyle={{ paddingBottom: 96 }}
      />
      <Tap
        onPress={() => addParty()}
        accessibilityLabel={t(words.add)}
        style={[styles.fab, { backgroundColor: c.fab }, elevation(c, 3)]}
      >
        <UserPlus size={20} color={c.onFab} />
        <T variant="label" color="onFab" style={styles.caps}>
          {t(words.add)}
        </T>
      </Tap>

      <BookSwitcher visible={switching} onClose={() => setSwitching(false)} books={books} activeId={book?.id} />
      <Sheet
        visible={filtering}
        onClose={() => setFiltering(false)}
        title={t('sortFilter')}
        footer={<Button label={t('apply')} onPress={() => setFiltering(false)} />}
      >
        <T variant="caption" color="text2">
          {t('show')}
        </T>
        <View style={styles.chips}>
          <Chip label={t('all')} selected={filter === 'all'} onPress={() => setFilter('all')} />
          {Object.entries(BALANCE_FILTERS).map(([value, key]) => (
            <Chip key={value} label={t(key)} selected={filter === value} onPress={() => setFilter(value)} />
          ))}
        </View>
        <T variant="caption" color="text2">
          {t('sortBy')}
        </T>
        <View style={styles.chips}>
          {Object.entries(SORT_KEYS).map(([value, key]) => (
            <Chip key={value} label={t(key)} selected={sort === value} onPress={() => setSort(value)} />
          ))}
        </View>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  caps: { textTransform: 'uppercase' },
  hero: { paddingHorizontal: space.sm },
  topBar: { flexDirection: 'row', alignItems: 'center' },
  bookButton: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: sizes.target, paddingHorizontal: space.sm },
  tabs: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  tab: { minHeight: 44, justifyContent: 'center', paddingHorizontal: space.sm, borderBottomWidth: 3 },
  staff: { flexDirection: 'row', alignItems: 'center', gap: space.xs, minHeight: 44, paddingHorizontal: space.sm },
  band: { position: 'absolute', left: 0, right: 0, top: 0, height: 64 },
  summary: { marginHorizontal: space.md, marginTop: space.md, marginBottom: space.md },
  totals: { flexDirection: 'row', paddingVertical: space.md },
  total: { flex: 1, alignItems: 'center', paddingHorizontal: space.sm },
  links: { flexDirection: 'row' },
  link: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.xs, minHeight: sizes.target, paddingHorizontal: space.xs },
  tools: { borderTopWidth: 0, borderBottomWidth: StyleSheet.hairlineWidth, paddingHorizontal: space.md, paddingTop: space.md },
  searchRow: { flexDirection: 'row', alignItems: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, paddingVertical: space.md },
  row: { flexDirection: 'row', alignItems: 'stretch', minHeight: sizes.row, borderBottomWidth: StyleSheet.hairlineWidth },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.md, paddingVertical: space.sm },
  amount: { minWidth: 112, maxWidth: '45%', justifyContent: 'center' },
  amountTap: { alignItems: 'flex-end', justifyContent: 'center', paddingHorizontal: space.md, minHeight: 32 },
  remind: { flexDirection: 'row', alignSelf: 'flex-end', alignItems: 'center', gap: space.xxs, paddingHorizontal: space.md, minHeight: 28 },
  fab: {
    position: 'absolute',
    right: space.lg,
    bottom: space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: 52,
    paddingHorizontal: space.xl,
    borderRadius: radius.full,
  },
});
