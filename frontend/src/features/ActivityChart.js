import { StyleSheet, View } from 'react-native';

import { activityBuckets } from '../domain/activity';
import { monthName } from '../domain/dates';
import { formatINR } from '../domain/money';
import { useT } from '../i18n';
import { Card } from '../ui/controls';
import { T } from '../ui/Text';
import { space, useTheme } from '../ui/theme';

const HEIGHT = 96;

/** Paired bars: gave (left) and received (right) per day or month. */
export function ActivityChart({ rows }) {
  const { c } = useTheme();
  const { t, lang } = useT();
  const { unit, buckets } = activityBuckets(rows);
  const max = Math.max(1, ...buckets.map((b) => Math.max(b.gave, b.got)));
  const label = (key) =>
    unit === 'day' ? `${Number(key.slice(8))}/${Number(key.slice(5, 7))}` : monthName(Number(key.slice(5, 7)) - 1, lang);
  const height = (value) => (value ? Math.max(4, Math.round((value / max) * HEIGHT)) : 0);

  return (
    <Card raised={false} style={{ padding: space.lg, gap: space.md }}>
      <View style={styles.legend}>
        <T variant="label" style={{ flex: 1 }}>
          {t('activity')}
        </T>
        {[['gave', 'gaveShort'], ['got', 'gotShort']].map(([color, key]) => (
          <View key={key} style={styles.legendItem}>
            <View style={[styles.swatch, { backgroundColor: c[color] }]} />
            <T variant="caption" color="text2">
              {t(key)}
            </T>
          </View>
        ))}
      </View>
      <View style={styles.bars}>
        {buckets.map((b) => (
          <View
            key={b.key}
            style={styles.group}
            accessible
            accessibilityLabel={`${label(b.key)}: ${t('gaveShort')} ${formatINR(b.gave)}, ${t('gotShort')} ${formatINR(b.got)}`}
          >
            <View style={styles.pair}>
              <View style={[styles.bar, { height: height(b.gave), backgroundColor: c.gave }]} />
              <View style={[styles.bar, { height: height(b.got), backgroundColor: c.got }]} />
            </View>
            <T variant="caption" color="text3" numberOfLines={1}>
              {label(b.key)}
            </T>
          </View>
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  legend: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  swatch: { width: 10, height: 10, borderRadius: 3 },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm },
  group: { flex: 1, alignItems: 'center', gap: space.xs },
  pair: { height: HEIGHT, flexDirection: 'row', alignItems: 'flex-end', gap: 3 },
  bar: { width: 12, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
});
