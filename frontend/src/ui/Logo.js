import Svg, { Path, Rect } from 'react-native-svg';

/** Original mark: a bound ledger with a marigold tick of trust. */
export function Logo({ size = 72, onDark = false }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 96 96" accessibilityLabel="Saakh">
      <Rect width="96" height="96" rx="28" fill={onDark ? '#6A58B5' : '#3B2F6B'} />
      <Rect x="24" y="20" width="50" height="58" rx="9" fill="#F7F5F0" />
      <Rect x="24" y="20" width="11" height="58" rx="5" fill="#BFB2F5" />
      <Path d="M43 35h22M43 45h14" stroke="#3B2F6B" strokeWidth="4.5" strokeLinecap="round" />
      <Path d="M43 62l8 8 18-19" fill="none" stroke="#F2B544" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
