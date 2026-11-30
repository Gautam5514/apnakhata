import { router } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton, OnHeader } from './controls';
import { T } from './Text';
import { radius, space, useTheme } from './theme';

export const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** Page wrapper: background, safe areas and an optional pinned footer. */
export function Screen({ children, header, footer, scroll = false, topInset = !header, bottomInset = true, contentStyle }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const body = scroll ? (
    <ScrollView
      style={styles.flex}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[{ padding: space.lg, paddingBottom: space.x3, gap: space.md }, contentStyle]}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.flex, contentStyle]}>{children}</View>
  );

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: c.bg, paddingTop: topInset ? insets.top : 0 }]}
      behavior={Platform.OS === 'web' ? undefined : 'padding'}
    >
      {header}
      {body}
      {footer ? (
        <View
          style={{
            padding: space.lg,
            paddingTop: space.md,
            paddingBottom: space.md + (bottomInset ? insets.bottom : 0),
            borderTopWidth: StyleSheet.hairlineWidth,
            borderTopColor: c.divider,
            backgroundColor: c.surface,
          }}
        >
          {footer}
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

/**
 * The blue app bar. Pass `tone` ("gave" or "got") for the white money-entry bar,
 * whose title takes the money colour.
 */
export function Header({ title, subtitle, badge, onBack = goBack, backIcon: BackIcon = ArrowLeft, right, onTitlePress, left, tone }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const blue = !tone;
  return (
    <OnHeader.Provider value={blue}>
      <View
        style={[
          styles.header,
          { paddingTop: insets.top + space.sm, backgroundColor: blue ? c.header : c.surface },
          !blue && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.divider },
        ]}
      >
        {blue ? null : <View style={[StyleSheet.absoluteFill, { height: insets.top, backgroundColor: c.header }]} />}
        {onBack ? <IconButton icon={BackIcon} label="Back" onPress={onBack} /> : <View style={{ width: space.sm }} />}
        {left}
        <View style={styles.flex}>
          <View style={styles.titleRow}>
            <T
              variant="titleL"
              color={tone || 'onHero'}
              numberOfLines={tone ? 2 : 1}
              onPress={onTitlePress}
              accessibilityRole="header"
              style={{ flexShrink: 1 }}
            >
              {title}
            </T>
            {badge ? (
              <View style={[styles.badge, { backgroundColor: 'rgba(255,255,255,0.18)' }]}>
                <T variant="caption" color="onHero">
                  {badge}
                </T>
              </View>
            ) : null}
          </View>
          {subtitle ? (
            <T variant="caption" color={blue ? 'onHeroMuted' : 'text3'} numberOfLines={1} onPress={onTitlePress}>
              {subtitle}
            </T>
          ) : null}
        </View>
        {right}
      </View>
    </OnHeader.Provider>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.sm,
    paddingBottom: space.sm,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  badge: { paddingHorizontal: space.sm, borderRadius: radius.xs },
});
