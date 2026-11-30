import { router, useLocalSearchParams } from 'expo-router';
import { Search, UserPlus } from 'lucide-react-native';
import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { useQuery } from '../db/client';
import { listParties } from '../db/repos';
import { filterParties } from '../domain/balance';
import { toISODate } from '../domain/dates';
import { useBook } from '../features/useBook';
import { useT } from '../i18n';
import { Avatar } from '../ui/Avatar';
import { Button, Field, Tap } from '../ui/controls';
import { Money, balanceTone } from '../ui/Money';
import { Header, Screen } from '../ui/Screen';
import { T } from '../ui/Text';
import { radius, space, useTheme } from '../ui/theme';

/** "Who?" step for gave or took money (?direction=GAVE|GOT). */
export default function Pick() {
  const params = useLocalSearchParams();
  const direction = params.direction === 'GOT' ? 'GOT' : 'GAVE';
  const { c } = useTheme();
  const { t } = useT();
  const { book } = useBook();
  const [query, setQuery] = useState('');
  const { data } = useQuery((db) => (book ? listParties(db, book.id) : Promise.resolve([])), [book?.id], []);
  const found = filterParties(data, { query, today: toISODate() });
  const addNew = () => router.replace({ pathname: '/party/new', params: { then: direction, ...(query.trim() ? { name: query.trim() } : {}) } });

  return (
    <Screen
      header={<Header title={t(direction === 'GAVE' ? 'whomGave' : 'whomTook')} />}
      footer={<Button label={t('newPerson')} icon={UserPlus} onPress={addNew} />}
    >
      <View style={{ padding: space.lg, paddingBottom: 0 }}>
        <Field icon={Search} placeholder={t('searchParties')} value={query} onChangeText={setQuery} />
      </View>
      <FlatList
        data={found}
        keyExtractor={(p) => p.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: space.lg }}
        renderItem={({ item }) => {
          const tone = balanceTone(item.balance_paise);
          return (
            <Tap
              scale={0.99}
              onPress={() => router.replace({ pathname: '/entry/new', params: { partyId: item.id, direction } })}
              style={[styles.row, { backgroundColor: c.surface, borderColor: c.divider }]}
            >
              <Avatar name={item.name} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <T variant="titleM" numberOfLines={1}>
                  {item.name}
                </T>
                <T variant="caption" color="text3">
                  {[item.kind === 'SUPPLIER' ? t('supplier') : null, item.phone || item.email].filter(Boolean).join(' · ')}
                </T>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Money paise={item.balance_paise} color={tone.color} />
                <T variant="caption" color="text3">
                  {t(tone.labelKey)}
                </T>
              </View>
            </Tap>
          );
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, marginBottom: space.sm, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth },
});
