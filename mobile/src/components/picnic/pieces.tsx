import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, Pattern, Rect, Stop, Text as SvgText } from 'react-native-svg';

import { Type } from '@/constants/theme';

import { TAG_RADII, usePicnic, WOBBLE } from './tokens';

/** Tablecloth behind every picnic screen. Two half-tone stripes crossing make the checks. */
export function Gingham() {
  const p = usePicnic();
  return (
    <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <Pattern id="gingham" width={36} height={36} patternUnits="userSpaceOnUse">
          <Rect x={0} y={0} width={36} height={36} fill={p.bg} />
          <Rect x={0} y={0} width={18} height={36} fill={p.check} />
          <Rect x={0} y={0} width={36} height={18} fill={p.check} />
        </Pattern>
      </Defs>
      <Rect x={0} y={0} width="100%" height="100%" fill="url(#gingham)" />
    </Svg>
  );
}

type InkCardProps = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Which wobble preset (0-3), or "tag" for the luggage-tag shape. */
  shape?: number | 'tag';
  fill?: string;
  borderColor?: string;
  borderWidth?: number;
  /** Hard offset shadow, no blur. */
  shadow?: number;
  /** Small rotation, in degrees, so stacked cards don't line up like a spreadsheet. */
  tilt?: number;
};

/**
 * The inked box: a solid fill, an ink outline with uneven corners, and a hard
 * offset shadow drawn as a second box behind it (native shadows blur).
 */
export function InkCard({ children, style, shape = 0, fill, borderColor, borderWidth = 2.5, shadow = 4, tilt = 0 }: InkCardProps) {
  const p = usePicnic();
  const radii = shape === 'tag' ? TAG_RADII : WOBBLE[shape % WOBBLE.length];
  return (
    <View style={[{ marginRight: shadow, marginBottom: shadow }, tilt ? { transform: [{ rotate: `${tilt}deg` }] } : null]}>
      {shadow > 0 && (
        <View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, radii, { top: shadow, left: shadow, right: -shadow, bottom: -shadow, backgroundColor: p.shadow }]}
        />
      )}
      <View style={[radii, { backgroundColor: fill ?? p.card, borderWidth, borderColor: borderColor ?? p.ink }, style]}>
        {shape === 'tag' && (
          <View
            pointerEvents="none"
            style={[styles.tagHole, { borderColor: p.ink, backgroundColor: p.bg }]}
          />
        )}
        {children}
      </View>
    </View>
  );
}

export const KNOT =
  'M75 168 C85 140 92 115 100 95 C110 70 125 50 145 55 C175 62 178 120 155 155 C140 178 60 178 45 155 C22 120 25 62 55 55 C75 50 90 70 100 95 C108 115 115 140 125 168';

/** Twist the pretzel, sitting (legs hooked over a rim) or waving. Keeps his own ink in dark mode. */
export function Twist({ size = 80, pose = 'sit' }: { size?: number; pose?: 'sit' | 'wave' | 'dance' }) {
  const ink = '#2A2521';
  return (
    <Svg width={size} height={size * 1.2} viewBox="0 0 200 240" accessibilityLabel="Twist the pretzel">
      {pose === 'sit' && (
        <>
          <Path d="M88 184 C90 200 100 206 112 204" stroke={ink} strokeWidth={7} fill="none" strokeLinecap="round" />
          <Path d="M112 184 C116 198 126 204 138 202" stroke={ink} strokeWidth={7} fill="none" strokeLinecap="round" />
          <Ellipse cx={118} cy={206} rx={13} ry={7} fill={ink} />
          <Ellipse cx={144} cy={204} rx={13} ry={7} fill={ink} />
        </>
      )}
      {pose !== 'sit' && (
        <>
          <Path d="M88 184 C87 200 84 212 78 222" stroke={ink} strokeWidth={6} fill="none" strokeLinecap="round" />
          {pose === 'dance' ? (
            <Path d="M112 184 C126 192 140 190 150 178" stroke={ink} strokeWidth={6} fill="none" strokeLinecap="round" />
          ) : (
            <Path d="M112 184 C113 200 116 212 122 222" stroke={ink} strokeWidth={6} fill="none" strokeLinecap="round" />
          )}
          <Ellipse cx={72} cy={226} rx={15} ry={8} fill={ink} />
          {pose === 'dance' ? (
            <Ellipse cx={156} cy={172} rx={14} ry={8} fill={ink} transform="rotate(-40 156 172)" />
          ) : (
            <Ellipse cx={128} cy={226} rx={15} ry={8} fill={ink} />
          )}
        </>
      )}
      <Path d="M31 112 C16 100 12 80 18 62" stroke={ink} strokeWidth={7} fill="none" strokeLinecap="round" />
      {pose !== 'sit' && (
        <Path d="M169 112 C184 100 190 82 184 64" stroke={ink} strokeWidth={7} fill="none" strokeLinecap="round" />
      )}
      <Path d={KNOT} stroke={ink} strokeWidth={38} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Path d={KNOT} stroke="#C68A4A" strokeWidth={30} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Path d={KNOT} stroke="#E2B47A" strokeWidth={5} fill="none" strokeLinecap="round" opacity={0.8} transform="translate(-3 -5)" />
      <Ellipse cx={90} cy={167} rx={5} ry={7} fill={ink} />
      <Ellipse cx={110} cy={167} rx={5} ry={7} fill={ink} />
      <Path d="M93 177 Q100 186 107 177" stroke={ink} strokeWidth={3} fill="none" strokeLinecap="round" />
      <Circle cx={18} cy={56} r={13} fill="#FBF7EE" stroke={ink} strokeWidth={4} />
      {pose !== 'sit' && <Circle cx={184} cy={58} r={13} fill="#FBF7EE" stroke={ink} strokeWidth={4} />}
    </Svg>
  );
}

/** Small pretzel knot, no face. Used for streak counts and progress. */
export function Knot({ size = 28, fill = '#C68A4A', outline = '#2A2521' }: { size?: number; fill?: string; outline?: string }) {
  return (
    <Svg width={size} height={size * 0.92} viewBox="12 28 176 162">
      <Path d={KNOT} stroke={outline} strokeWidth={44} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Path d={KNOT} stroke={fill} strokeWidth={28} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/**
 * "snack track" in baked pretzel dough: a golden-brown gradient, salt flakes,
 * ink outline and a hard ink shadow, each letter knocked a little off true.
 */
export function Logo({ height = 30 }: { height?: number }) {
  const p = usePicnic();
  const fontSize = height;
  const width = fontSize * 5.6;
  const y = fontSize * 0.92;
  const rotate = [-5, 3, -2, 5, -3, 0, 4, -5, 2, -3, 4];
  const shared = { fontFamily: Type.logo, fontSize, x: 2, y, rotate } as const;
  return (
    <Svg width={width} height={fontSize * 1.25} accessibilityLabel="snack track">
      <Defs>
        <LinearGradient id="dough" x1="0" y1="0" x2="0.3" y2="1">
          <Stop offset="0" stopColor="#DDA868" />
          <Stop offset="0.45" stopColor="#C68A4A" />
          <Stop offset="1" stopColor="#A86D35" />
        </LinearGradient>
        <Pattern id="salt" width={10} height={9} patternUnits="userSpaceOnUse">
          <Circle cx={2} cy={2} r={1.1} fill="#FBF7EE" />
          <Circle cx={7} cy={6.5} r={0.9} fill="#FBF7EE" />
        </Pattern>
      </Defs>
      <SvgText {...shared} x={4} y={y + 2} fill={p.shadow} stroke={p.shadow} strokeWidth={1.5}>
        snack track
      </SvgText>
      <SvgText {...shared} fill="url(#dough)" stroke={p.logoStroke} strokeWidth={1.5}>
        snack track
      </SvgText>
      <SvgText {...shared} fill="url(#salt)">
        snack track
      </SvgText>
    </Svg>
  );
}

type PlateProps = {
  size?: number;
  /** 0..1+, how full the rim is. Over 1 just reads as a full rim. */
  fraction: number;
  /** Rim color; defaults to the calorie tangerine. Coach mode passes red when over. */
  color?: string;
  children?: ReactNode;
};

/** The calorie counter: a plate whose rim fills as the day fills. */
export function Plate({ size = 250, fraction, color, children }: PlateProps) {
  const p = usePicnic();
  const r = 106;
  const circ = 2 * Math.PI * r;
  const filled = Math.max(0, Math.min(1, fraction)) * circ;
  return (
    <View style={{ width: size + 5, height: size + 5 }}>
      <Svg width={size + 5} height={size + 5} viewBox="0 0 261 261">
        <Circle cx={132} cy={133} r={122} fill={p.shadow} />
        <Circle cx={128} cy={128} r={122} fill={p.card} stroke={p.ink} strokeWidth={3} />
        <Circle cx={128} cy={128} r={r} fill="none" stroke={p.track} strokeWidth={16} />
        {filled > 0 && (
          <Circle
            cx={128}
            cy={128}
            r={r}
            fill="none"
            stroke={color ?? p.cal}
            strokeWidth={16}
            strokeLinecap="round"
            strokeDasharray={`${filled} ${circ}`}
            transform="rotate(-90 128 128)"
          />
        )}
        <Circle cx={128} cy={128} r={92} fill={p.card} stroke={p.ink} strokeWidth={2} />
        <Circle cx={128} cy={128} r={84} fill="none" stroke={p.track} strokeWidth={1.5} strokeDasharray="4 5" />
      </Svg>
      <View style={[StyleSheet.absoluteFill, styles.center, { right: 5, bottom: 5 }]}>{children}</View>
    </View>
  );
}

/** Mason jar for water; fills from the bottom. */
export function MasonJar({ fraction, width = 56 }: { fraction: number; width?: number }) {
  const p = usePicnic();
  const f = Math.max(0, Math.min(1, fraction));
  const top = 75.5 - 60 * f;
  return (
    <Svg width={width} height={(width * 80) / 60} viewBox="0 0 60 80">
      <Path d="M8 20 Q8 14 14 14 H46 Q52 14 52 20 V72 Q52 78 46 78 H14 Q8 78 8 72 Z" fill={p.card} />
      {f > 0 && (
        <Path
          d={`M10.5 ${top} C20 ${top - 3} 30 ${top + 3} 40 ${top - 1} C45 ${top - 2} 48 ${top - 1} 49.5 ${top} V72 Q49.5 75.5 46 75.5 H14 Q10.5 75.5 10.5 72 Z`}
          fill={p.water}
        />
      )}
      <Path d="M8 20 Q8 14 14 14 H46 Q52 14 52 20 V72 Q52 78 46 78 H14 Q8 78 8 72 Z" fill="none" stroke={p.ink} strokeWidth={3} strokeLinejoin="round" />
      <Rect x={12} y={3} width={36} height={11} rx={3} fill={p.carbs} stroke={p.ink} strokeWidth={2.5} />
    </Svg>
  );
}

export type BentoItem = { key: string; label: string; current: number; target: number; unit: string; color: string };

/** Macros as a bento box: each compartment fills from the bottom with its own color. */
export function Bento({ items }: { items: BentoItem[] }) {
  const p = usePicnic();
  return (
    <InkCard fill={p.tray} borderWidth={3} shape={1} style={styles.bento}>
      {items.map((it, i) => {
        const pct = it.target > 0 ? Math.max(0, Math.min(1, it.current / it.target)) : 0;
        return (
          <View
            key={it.key}
            style={[styles.compartment, WOBBLE[(i + 2) % WOBBLE.length], { backgroundColor: p.card, borderColor: p.ink }]}
            accessibilityLabel={`${it.label}, ${Math.round(it.current)} of ${Math.round(it.target)}${it.unit}`}
          >
            {pct > 0 && (
              <View
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: 0,
                  height: `${pct * 100}%`,
                  backgroundColor: it.color,
                  opacity: 0.85,
                  borderTopWidth: pct < 1 ? 2.5 : 0,
                  borderTopColor: p.ink,
                }}
              />
            )}
            <Text style={[styles.compLabel, { color: p.ink }]}>{it.label}</Text>
            <Text style={[styles.compValue, { color: p.ink }]}>
              {Math.round(it.current)}
              <Text style={styles.compUnit}>
                {' '}/ {Math.round(it.target)}
                {it.unit}
              </Text>
            </Text>
          </View>
        );
      })}
    </InkCard>
  );
}

const styles = StyleSheet.create({
  tagHole: {
    position: 'absolute',
    left: 14,
    top: 20,
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2.5,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  bento: {
    padding: 10,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  compartment: {
    flexBasis: '46%',
    flexGrow: 1,
    height: 88,
    borderWidth: 2.5,
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  compLabel: {
    fontFamily: Type.displaySemi,
    fontSize: 14,
  },
  compValue: {
    fontFamily: Type.bodyBold,
    fontSize: 22,
  },
  compUnit: {
    fontFamily: Type.bodyMedium,
    fontSize: 13,
  },
});
