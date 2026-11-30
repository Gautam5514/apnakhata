import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

/**
 * Original mark: a bound ledger with a marigold tick of trust.
 * The app icon is the same drawing (scripts/make-brand-assets.py); keep the two in step.
 */
export function Logo({ size = 72, onDark = false }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 96 96" accessibilityLabel="Saakh">
      <Defs>
        <LinearGradient id="saakh-tile" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={onDark ? '#7D6BD0' : '#5142A0'} />
          <Stop offset="1" stopColor={onDark ? '#4A3B8F' : '#1E1640'} />
        </LinearGradient>
        <LinearGradient id="saakh-page" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset="1" stopColor="#ECE7DC" />
        </LinearGradient>
        <LinearGradient id="saakh-spine" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#D6CCFF" />
          <Stop offset="1" stopColor="#9F8CEB" />
        </LinearGradient>
        <LinearGradient id="saakh-tick" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFD98A" />
          <Stop offset="1" stopColor="#EFA21E" />
        </LinearGradient>
      </Defs>
      <Rect width="96" height="96" rx="26" fill="url(#saakh-tile)" />
      {/* Soft shadows under the page and the tick give the mark its depth. */}
      <Rect x="27" y="23" width="46" height="55" rx="9" fill="#0A061E" opacity="0.22" />
      <Rect x="27" y="20" width="46" height="55" rx="9" fill="url(#saakh-page)" />
      <Rect x="23" y="20" width="12" height="55" rx="6" fill="url(#saakh-spine)" />
      <Path d="M44 34.5h18M44 44.5h11" stroke="#3F3275" strokeWidth="4.2" strokeLinecap="round" />
      <Path d="M43 60.2l7.8 7.8 17-18.8" fill="none" stroke="#0A061E" opacity="0.2" strokeWidth="7.8" strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M43 59l7.8 7.8 17-18.8" fill="none" stroke="url(#saakh-tick)" strokeWidth="7.8" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
