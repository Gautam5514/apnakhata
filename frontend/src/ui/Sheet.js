import { X } from 'lucide-react-native';
import { Modal, Pressable, ScrollView, StyleSheet, View, KeyboardAvoidingView, Platform } from 'react-native';
import Animated, { SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from './controls';
import { T } from './Text';
import { radius, sizes, space, useTheme } from './theme';

/** Resolves once a closing sheet is out of the way, before opening another surface. */
export const afterSheetCloses = () => new Promise((resolve) => setTimeout(resolve, Platform.OS === 'ios' ? 450 : 0));

/** Bottom sheet with a scrim, a drag-handle cue and an explicit close button. */
export function Sheet({ visible, onClose, title, children, footer }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  if (!visible) return null;
  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'web' ? undefined : 'padding'}>
        <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: c.scrim }]} onPress={onClose} accessibilityLabel="Close" />
        <Animated.View
          entering={SlideInDown.duration(300)}
          accessibilityViewIsModal
          style={[styles.sheet, { backgroundColor: c.surface, paddingBottom: insets.bottom + space.lg }]}
        >
          <View style={[styles.handle, { backgroundColor: c.divider }]} />
          <View style={styles.titleRow}>
            <T variant="titleL" style={{ flex: 1 }} accessibilityRole="header">
              {title}
            </T>
            <IconButton icon={X} label="Close" onPress={onClose} />
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: space.xl, gap: space.md }}>
            {children}
          </ScrollView>
          {footer ? <View style={{ paddingHorizontal: space.xl, paddingTop: space.lg }}>{footer}</View> : null}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  sheet: { width: '100%', maxWidth: sizes.maxWidth, maxHeight: '92%', borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, marginTop: space.sm },
  titleRow: { flexDirection: 'row', alignItems: 'center', paddingLeft: space.xl, paddingRight: space.sm, paddingVertical: space.xs },
});
