import { BookOpen, ChartPie, Landmark, Menu, ReceiptText } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '../i18n';
import { haptics } from '../services/haptics';
import { Tap } from './controls';
import { T } from './Text';
import { radius, space, useTheme } from './theme';

const ITEMS = {
  index: [BookOpen, 'khata'], overview: [ChartPie, 'overview'], expenses: [ReceiptText, 'expenses'], loans: [Landmark, 'loans'], more: [Menu, 'more'],
};

/** Labelled bottom tabs with a pill behind the active icon. */
export function TabBar({ state, emitter, navigateToTab }) {
  const { c } = useTheme();
  const { t } = useT();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { backgroundColor: c.surface, borderTopColor: c.divider, paddingBottom: insets.bottom + space.xs }]}>
      {state.routes.map((route, index) => {
        const item = ITEMS[route.name];
        if (!item) return null;
        const [Icon, key] = item;
        const focused = state.index === index;
        return (
          <Tap
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={t(key)}
            style={styles.item}
            onPress={() => {
              haptics.select();
              const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!focused && !event.defaultPrevented) navigateToTab(route.key);
            }}
          >
            <View style={[styles.pill, focused && { backgroundColor: c.primaryContainer }]}>
              <Icon size={22} color={focused ? c.onPrimaryContainer : c.text3} strokeWidth={focused ? 2.5 : 2} />
            </View>
            <T variant="caption" color={focused ? 'text' : 'text3'} weight={focused ? 600 : 500} numberOfLines={1} maxFontSizeMultiplier={1.4}>
              {t(key)}
            </T>
          </Tap>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, paddingTop: space.sm },
  item: { flex: 1, alignItems: 'center', gap: space.xxs, minHeight: 56 },
  pill: { width: 52, height: 30, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
});
