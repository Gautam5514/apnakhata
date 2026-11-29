import { CircleCheck, TriangleAlert } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '../i18n';
import { hideToast, useUi } from '../store/ui';
import { Button, Field, Tap } from './controls';
import { Sheet } from './Sheet';
import { T } from './Text';
import { elevation, radius, sizes, space, useTheme } from './theme';

/** Toasts sit at the top so they never cover the money buttons. */
export function ToastHost() {
  const toast = useUi((s) => s.toast);
  const insets = useSafeAreaInsets();
  const { c } = useTheme();

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(hideToast, toast.actionLabel ? 6000 : 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  if (!toast) return null;
  const Icon = toast.tone === 'error' ? TriangleAlert : CircleCheck;
  return (
    <View style={[styles.toastWrap, { top: insets.top + space.sm }]}>
      <Animated.View
        key={toast.id}
        entering={FadeInUp.duration(200)}
        exiting={FadeOutUp.duration(150)}
        accessibilityLiveRegion="polite"
        style={[styles.toast, { backgroundColor: c.text }, elevation(c, 2)]}
      >
        <Icon size={20} color={c.bg} />
        <T variant="bodyS" color="bg" weight={500} style={{ flex: 1 }}>
          {toast.message}
        </T>
        {toast.actionLabel ? (
          <Tap
            onPress={() => {
              hideToast();
              toast.onAction?.();
            }}
            style={[styles.toastAction, { backgroundColor: c.accentFill }]}
          >
            <T variant="caption" color="onAccentFill" weight={700}>
              {toast.actionLabel}
            </T>
          </Tap>
        ) : null}
      </Animated.View>
    </View>
  );
}

export function ConfirmHost() {
  const request = useUi((s) => s.confirm);
  // Keyed so typed confirmation text never carries over to the next request.
  return request ? <ConfirmSheet key={request.id} request={request} /> : null;
}

function ConfirmSheet({ request }) {
  const { t } = useT();
  const [typed, setTyped] = useState('');
  const blocked = Boolean(request.requireText) && typed.trim() !== request.requireText;
  return (
    <Sheet
      visible
      title={request.title}
      onClose={() => request.resolve(false)}
      footer={
        <View style={{ flexDirection: 'row', gap: space.md }}>
          <Button label={t('cancel')} tone="outline" style={{ flex: 1 }} onPress={() => request.resolve(false)} />
          <Button
            label={request.confirmLabel}
            tone={request.danger ? 'danger' : 'primary'}
            style={{ flex: 1 }}
            disabled={blocked}
            onPress={() => request.resolve(true)}
          />
        </View>
      }
    >
      {request.message ? <T color="text2">{request.message}</T> : null}
      {request.requireText ? (
        <Field
          label={t('typeToConfirm', { text: request.requireText })}
          value={typed}
          onChangeText={setTyped}
          autoCapitalize="none"
          autoCorrect={false}
        />
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  toastWrap: { position: 'absolute', left: space.lg, right: space.lg, alignItems: 'center', zIndex: 50, pointerEvents: 'box-none' },
  toast: {
    width: '100%',
    maxWidth: sizes.maxWidth - 2 * space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 52,
    paddingLeft: space.lg,
    paddingRight: space.sm,
    paddingVertical: space.sm,
    borderRadius: radius.md,
  },
  toastAction: { minHeight: 36, justifyContent: 'center', paddingHorizontal: space.lg, borderRadius: radius.full },
});
