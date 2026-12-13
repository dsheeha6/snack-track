import type { ColorValue } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { KNOT } from './pieces';

// Drawn here rather than pulled from an icon font: three glyphs, and they're ours.
// A plate, a row of plates on a table, and a pretzel.
type IconProps = { color: ColorValue };

export function TodayIcon({ color }: IconProps) {
  return (
    <Svg width={20} height={20} viewBox="0 0 20 20" fill="none" stroke={color} strokeWidth={2}>
      <Circle cx={10} cy={10} r={7.5} />
      <Circle cx={10} cy={10} r={3.5} />
    </Svg>
  );
}

export function WeekIcon({ color }: IconProps) {
  return (
    <Svg width={20} height={20} viewBox="0 0 20 20" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round">
      <Circle cx={5} cy={10} r={3} />
      <Circle cx={15} cy={10} r={3} />
      <Path d="M1 16 H19" />
    </Svg>
  );
}

export function YouIcon({ color }: IconProps) {
  return (
    <Svg width={22} height={20} viewBox="12 28 176 162" fill="none">
      <Path d={KNOT} stroke={color} strokeWidth={20} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
