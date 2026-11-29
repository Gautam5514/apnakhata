import { View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { Button } from './controls';
import { T } from './Text';
import { space, useTheme } from './theme';

/** Line drawing of an open ledger; `kind` changes the corner mark. */
function Drawing({ kind }) {
  const { c } = useTheme();
  const line = { stroke: c.primary, strokeWidth: 2.5, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' };
  return (
    <Svg width={150} height={112} viewBox="0 0 150 112">
      <Circle cx="75" cy="56" r="52" fill={c.primaryContainer} />
      <Path d="M75 34C62 25 44 25 30 30v56c14-5 32-5 45 4 13-9 31-9 45-4V30c-14-5-32-5-45 4z" fill={c.surface} {...{ stroke: c.primary, strokeWidth: 2.5, strokeLinejoin: 'round' }} />
      <Path d="M75 34v56M42 44h20M42 54h20M42 64h13M88 44h20M88 54h13" {...line} />
      <Rect x="104" y="70" width="34" height="34" rx="17" fill={c.accentFill} />
      {kind === 'search' ? (
        <Path d="M118 84a6 6 0 1 0 8 8 6 6 0 0 0-8-8zm8 9 5 5" stroke={c.onAccentFill} strokeWidth="3" strokeLinecap="round" fill="none" />
      ) : kind === 'done' ? (
        <Path d="M113 87l6 6 11-12" stroke={c.onAccentFill} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      ) : (
        <Path d="M121 79v16M113 87h16" stroke={c.onAccentFill} strokeWidth="3.5" strokeLinecap="round" />
      )}
    </Svg>
  );
}

export function EmptyState({ kind = 'add', title, body, actionLabel, onAction }) {
  return (
    <View style={{ alignItems: 'center', padding: space.x3, gap: space.sm }}>
      <Drawing kind={kind} />
      <T variant="titleM" center style={{ marginTop: space.sm }}>
        {title}
      </T>
      {body ? (
        <T variant="bodyS" color="text2" center style={{ maxWidth: 300 }}>
          {body}
        </T>
      ) : null}
      {actionLabel ? <Button label={actionLabel} onPress={onAction} tone="soft" style={{ marginTop: space.md }} /> : null}
    </View>
  );
}
