import { LinearGradient } from 'expo-linear-gradient';
import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Bell, ChartColumn, ChevronDown, Eye, EyeOff, Plus, Search, SlidersHorizontal, Store, Wallet, X } from 'lucide-react-native';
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
import { Button, Card, Chip, Field, IconButton, Segmented, Tap } from '../../ui/controls';
import { EmptyState } from '../../ui/EmptyState';
import { Money, balanceTone } from '../../ui/Money';
import { Sheet } from '../../ui/Sheet';
import { T } from '../../ui/Text';
import { radius, sizes, space, useTheme } from '../../ui/theme';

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

  return (
    <Tap
      scale={0.99}
      onPress={() => router.push(`/party/${party.id}`)}
      style={[styles.row, { backgroundColor: c.surface, borderColor: c.divider }]}
    >
      <Avatar name={party.name} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <T variant="titleM" numberOfLines={1}>
          {party.name}
        </T>
        <T variant="caption" color={due?.color || 'text3'} numberOfLines={1}>
          {due?.text || activity}
        </T>
      </View>
      <View style={styles.amount}>
        <Money paise={party.balance_paise} color={tone.color} hidden={hidden} />
        <T variant="caption" color="text3">
          {t(tone.labelKey)}
        </T>
        {due?.state === 'overdue' && party.balance_paise > 0 ? (
          <Tap
            onPress={() => router.push(`/party/${party.id}/remind`)}
            hitSlop={10}
            style={[styles.remind, { backgroundColor: c.primaryContainer }]}
          >
            <T variant="caption" color="onPrimaryContainer" weight={600}>
              {t('remind')}
            </T>
          </Tap>
        ) : null}
      </View>
    </Tap>
  );
});

function Total({ label, paise, color, hidden }) {
  return (
    <View style={{ flex: 1, gap: space.xxs }}>
      <T variant="caption" color="text2">
        {label}
      </T>
      <Money paise={paise} variant="headline" color={color} hidden={hidden} />
    </View>
  );
}

/** The ledger home: customers and suppliers, each with its own totals. */
export default function Khata() {
  const { c } = useTheme();
  const { t, lang } = useT();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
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
      <LinearGradient colors={[c.heroStart, c.heroEnd]} style={[styles.hero, { paddingTop: insets.top + space.sm }]}>
        <View style={styles.topBar}>
          <Tap onPress={() => setSwitching(true)} style={styles.bookButton} accessibilityLabel={t('yourBooks')}>
            <View style={styles.bookIcon}>
              <Store size={20} color="#241700" />
            </View>
            <T variant="titleM" color="onHero" numberOfLines={1} style={{ flexShrink: 1 }}>
              {book?.name || ' '}
            </T>
            <ChevronDown size={20} color={c.onHero} />
          </Tap>
          <IconButton
            icon={hidden ? EyeOff : Eye}
            label={t(hidden ? 'showAmounts' : 'hideAmounts')}
            color="onHero"
            onPress={() => save({ hideAmounts: !hidden })}
          />
          <IconButton icon={Bell} label={t('reminders')} color="onHero" onPress={() => router.push('/reminders')} />
        </View>
      </LinearGradient>

      <View style={styles.pad}>
        <Card style={styles.summary}>
          <View style={styles.kinds}>
            <Segmented
              value={kind}
              onChange={setKind}
              options={Object.entries(KINDS).map(([value, item]) => ({ value, label: t(item.tab) }))}
            />
          </View>
          <View style={styles.totals}>
            <Total label={t('toCollect')} paise={totals.toCollect} color="gave" hidden={hidden} />
            <View style={{ width: 1, backgroundColor: c.divider }} />
            <Total label={t('toPay')} paise={totals.toPay} color="got" hidden={hidden} />
          </View>
          <View style={[styles.links, { borderTopColor: c.divider, backgroundColor: c.surface2 }]}>
            <Button label={t('reports')} icon={ChartColumn} tone="ghost" height={46} style={{ flex: 1 }} onPress={() => router.push('/report')} />
            <Button label={t('cashbook')} icon={Wallet} tone="ghost" height={46} style={{ flex: 1 }} onPress={() => router.push('/cashbook')} />
          </View>
        </Card>

        <View style={styles.searchRow}>
          <Field
            icon={Search}
            placeholder={t('searchParties')}
            value={query}
            onChangeText={setQuery}
            style={{ flex: 1 }}
            right={query ? <IconButton icon={X} label="Clear search" size={18} onPress={() => setQuery('')} /> : null}
          />
          <Tap
            accessibilityLabel={t('sortFilter')}
            onPress={() => setFiltering(true)}
            style={[styles.filterButton, { backgroundColor: c.surface, borderColor: c.divider }]}
          >
            <SlidersHorizontal size={22} color={c.primary} />
          </Tap>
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
      {focused ? <StatusBar style="light" /> : null}
      <FlatList
        data={visible}
        keyExtractor={(party) => party.id}
        renderItem={({ item }) => (
          <View style={styles.pad}>
            <PartyRow party={item} hidden={hidden} t={t} lang={lang} />
          </View>
        )}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: space.lg }}
      />
      {/* A docked bar, not a floating button, so amounts are never covered. */}
      <View style={[styles.addBar, { backgroundColor: c.bg, borderTopColor: c.divider }]}>
        <Button label={t(words.add)} icon={Plus} onPress={() => addParty()} />
      </View>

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
  hero: { paddingHorizontal: space.lg, paddingBottom: space.x5, borderBottomLeftRadius: radius.xl, borderBottomRightRadius: radius.xl, gap: space.md },
  topBar: { flexDirection: 'row', alignItems: 'center' },
  bookButton: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: sizes.target },
  bookIcon: { width: 38, height: 38, borderRadius: radius.sm + 2, backgroundColor: '#F2B544', alignItems: 'center', justifyContent: 'center' },
  pad: { paddingHorizontal: space.lg },
  summary: { marginTop: -space.xxl - space.xs },
  kinds: { paddingHorizontal: space.md, paddingTop: space.md },
  totals: { flexDirection: 'row', gap: space.lg, padding: space.xl },
  links: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth },
  searchRow: { flexDirection: 'row', gap: space.sm, marginTop: space.lg },
  filterButton: { width: 54, borderRadius: radius.md, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, paddingVertical: space.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: sizes.row,
    padding: space.md,
    marginBottom: space.sm,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  amount: { alignItems: 'flex-end', maxWidth: '45%' },
  remind: { marginTop: space.xs, paddingHorizontal: space.md, minHeight: 28, justifyContent: 'center', borderRadius: radius.full },
  addBar: { paddingHorizontal: space.lg, paddingVertical: space.sm, borderTopWidth: StyleSheet.hairlineWidth },
});
