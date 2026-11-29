import { router } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from './controls';
import { T } from './Text';
import { space, useTheme } from './theme';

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

export function Header({ title, subtitle, onBack = goBack, backIcon: BackIcon = ArrowLeft, right, onTitlePress, left }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.header,
        { paddingTop: insets.top + space.xs, backgroundColor: c.bg, borderBottomColor: c.divider },
      ]}
    >
      {onBack ? <IconButton icon={BackIcon} label="Back" onPress={onBack} /> : <View style={{ width: space.sm }} />}
      {left}
      <View style={styles.flex}>
        <T variant="titleL" numberOfLines={1} onPress={onTitlePress} accessibilityRole="header">
          {title}
        </T>
        {subtitle ? (
          <T variant="caption" color="text3" numberOfLines={1} onPress={onTitlePress}>
            {subtitle}
          </T>
        ) : null}
      </View>
      {right}
    </View>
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
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
