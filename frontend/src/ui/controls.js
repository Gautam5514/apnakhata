import { ChevronRight } from 'lucide-react-native';
import { createContext, useContext, useState } from 'react';
import { Pressable, StyleSheet, Switch, TextInput, View } from 'react-native';

import { haptics } from '../services/haptics';
import { T } from './Text';
import { elevation, fonts, radius, sizes, space, useTheme } from './theme';

/** True inside the blue app bar, so its icons turn white without being told. */
export const OnHeader = createContext(false);

/** Pressable with a quick scale-and-fade response. */
export function Tap({ style, children, disabled, scale = 0.98, onPress, ...props }) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      {...props}
      style={({ pressed }) => [
        typeof style === 'function' ? style(pressed) : style,
        pressed && { transform: [{ scale }], opacity: 0.88 },
        disabled && { opacity: 0.45 },
      ]}
    >
      {children}
    </Pressable>
  );
}

const TONES = {
  primary: { bg: 'primary', fg: 'onPrimary' },
  accent: { bg: 'accentFill', fg: 'onAccentFill' },
  gave: { bg: 'gaveFill', fg: 'onSemantic' },
  got: { bg: 'gotFill', fg: 'onSemantic' },
  soft: { bg: 'primaryContainer', fg: 'onPrimaryContainer' },
  outline: { bg: 'transparent', fg: 'text', border: 'outline' },
  ghost: { bg: 'transparent', fg: 'primary' },
  danger: { bg: 'transparent', fg: 'error', border: 'error' },
};

export function Button({ label, onPress, tone = 'primary', icon: Icon, disabled, style, height = 52, caps }) {
  const { c } = useTheme();
  const { bg, fg, border } = TONES[tone];
  return (
    <Tap
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={label}
      style={[
        styles.button,
        { minHeight: height, backgroundColor: c[bg] ?? bg },
        border && { borderWidth: 1, borderColor: c[border] },
        style,
      ]}
    >
      {Icon ? <Icon size={20} color={c[fg]} strokeWidth={2.25} /> : null}
      <T variant="label" color={fg} center numberOfLines={2} style={[{ flexShrink: 1 }, caps && styles.caps]}>
        {label}
      </T>
    </Tap>
  );
}

export function IconButton({ icon: Icon, label, onPress, color, background, size = sizes.icon, disabled }) {
  const { c } = useTheme();
  const onHeader = useContext(OnHeader);
  const tint = color ?? (onHeader ? 'onHero' : 'text');
  return (
    <Tap
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={label}
      scale={0.9}
      style={[styles.iconButton, background && { backgroundColor: c[background] ?? background }]}
    >
      <Icon size={size} color={c[tint] ?? tint} strokeWidth={2} />
    </Tap>
  );
}

export function Chip({ label, selected, onPress, icon: Icon, onClear, clearIcon: ClearIcon }) {
  const { c } = useTheme();
  const fg = selected ? c.onPrimaryContainer : c.text2;
  return (
    <Tap
      onPress={() => {
        haptics.select();
        onPress?.();
      }}
      accessibilityState={{ selected: Boolean(selected) }}
      style={[
        styles.chip,
        {
          backgroundColor: selected ? c.primaryContainer : c.surface,
          borderColor: selected ? c.primary : c.divider,
        },
      ]}
    >
      {Icon ? <Icon size={16} color={fg} /> : null}
      <T variant="caption" color={fg} weight={selected ? 600 : 500}>
        {label}
      </T>
      {onClear && ClearIcon ? (
        <Pressable onPress={onClear} hitSlop={12} accessibilityLabel="Clear">
          <ClearIcon size={14} color={fg} />
        </Pressable>
      ) : null}
    </Tap>
  );
}

export function Segmented({ options, value, onChange }) {
  const { c } = useTheme();
  return (
    <View style={[styles.segmented, { backgroundColor: c.surface2 }]} accessibilityRole="tablist">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Tap
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => {
              haptics.select();
              onChange(option.value);
            }}
            style={[styles.segment, active && [{ backgroundColor: c.surface }, elevation(c, 1)]]}
          >
            <T variant="label" color={active ? 'primary' : 'text2'} weight={active ? 600 : 500} numberOfLines={1}>
              {option.label}
            </T>
          </Tap>
        );
      })}
    </View>
  );
}

export function Field({ label, hint, error, icon: Icon, style, inputStyle, right, compact, ...props }) {
  const { c } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View style={[{ gap: space.xs }, style]}>
      {label ? (
        <T variant="caption" color="text2">
          {label}
          {hint ? <T variant="caption" color="text3">{`  ${hint}`}</T> : null}
        </T>
      ) : null}
      <View
        style={[
          styles.field,
          { backgroundColor: compact ? c.surface2 : c.surface, borderColor: error ? c.error : focused ? c.primary : c.divider },
          compact && styles.compactField,
        ]}
      >
        {Icon ? <Icon size={20} color={c.text3} /> : null}
        <TextInput
          placeholderTextColor={c.text3}
          accessibilityLabel={label || props.placeholder}
          maxFontSizeMultiplier={2}
          {...props}
          onFocus={(e) => {
            setFocused(true);
            props.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            props.onBlur?.(e);
          }}
          style={[styles.input, compact && styles.compactInput, { color: c.text, fontFamily: fonts[400], outlineStyle: 'none' }, inputStyle]}
        />
        {right}
      </View>
      {error ? (
        <T variant="caption" color="error">
          {error}
        </T>
      ) : null}
    </View>
  );
}

export function Card({ children, style, raised = true }) {
  const { c, isDark } = useTheme();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: c.surface, borderColor: c.divider },
        raised && !isDark && elevation(c, 1),
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function ListRow({ icon: Icon, title, subtitle, value, onPress, toggle, onToggle, danger, last, right }) {
  const { c } = useTheme();
  const content = (
    <View style={[styles.row, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.divider }]}>
      {Icon ? (
        <View style={[styles.rowIcon, { backgroundColor: danger ? c.gaveContainer : c.primaryContainer }]}>
          <Icon size={20} color={danger ? c.error : c.onPrimaryContainer} />
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <T variant="label" color={danger ? 'error' : 'text'} weight={500}>
          {title}
        </T>
        {subtitle ? (
          <T variant="caption" color="text3">
            {subtitle}
          </T>
        ) : null}
      </View>
      {value ? (
        <T variant="bodyS" color="text2">
          {value}
        </T>
      ) : null}
      {right}
      {onToggle ? (
        <Switch
          value={toggle}
          onValueChange={onToggle}
          trackColor={{ true: c.primary, false: c.outline }}
          thumbColor="#FFFFFF"
          activeThumbColor="#FFFFFF"
          accessibilityLabel={title}
        />
      ) : onPress ? (
        <ChevronRight size={18} color={c.text3} />
      ) : null}
    </View>
  );
  return onPress ? (
    <Tap onPress={onPress} scale={0.995}>
      {content}
    </Tap>
  ) : (
    content
  );
}

const styles = StyleSheet.create({
  caps: { textTransform: 'uppercase', letterSpacing: 0.4 },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    borderRadius: radius.md,
  },
  iconButton: { width: sizes.target, height: sizes.target, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + 2,
    minHeight: 40,
    paddingHorizontal: space.md + 2,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  segmented: { flexDirection: 'row', padding: space.xs, borderRadius: radius.md, gap: space.xs },
  segment: { flex: 1, minHeight: 42, alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm, paddingHorizontal: space.sm },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: 54,
    paddingHorizontal: space.md + 2,
    borderWidth: 1.5,
    borderRadius: radius.md,
  },
  compactField: { minHeight: 48, borderWidth: 1 },
  compactInput: { fontSize: 15, paddingVertical: space.sm },
  input: { flex: 1, fontSize: 16, paddingVertical: space.md, minWidth: 0 },
  card: { borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 64, paddingHorizontal: space.lg, paddingVertical: space.sm },
  rowIcon: { width: 38, height: 38, borderRadius: radius.sm + 2, alignItems: 'center', justifyContent: 'center' },
});
