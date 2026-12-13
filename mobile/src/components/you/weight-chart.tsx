import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';

import { usePicnic } from '@/components/picnic/tokens';
import { Type } from '@/constants/theme';
import { localDateString } from '@/lib/meals';
import { shortDate, trendLine, type TrendPoint } from '@/lib/weights';

const HEIGHT = 128;
const TOP = 14;
const PLOT = 84;
const LABELS = 34;

/** Weigh-ins as open dots, the smoothed trend as the line. */
export function WeightChart({ points }: { points: TrendPoint[] }) {
  const p = usePicnic();
  const [width, setWidth] = useState(0);

  const values = points.map((pt) => pt.weight);
  const { low, step } = niceScale(Math.min(...values), Math.max(...values));
  const first = points[0].day;
  const span = Math.max(1, points[points.length - 1].day - first);
  const right = Math.max(0, width - LABELS);
  const x = (day: number) => 6 + ((day - first) / span) * (right - 12);
  const y = (lb: number) => TOP + PLOT - ((lb - low) / (step * 2)) * PLOT;
  const last = points[points.length - 1];

  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      accessible
      accessibilityLabel={`Weight chart, ${shortDate(points[0].date)} to ${shortDate(last.date)}. ${trendLine(points) ?? ''}`}
    >
      <View style={{ height: HEIGHT }}>
        {width > 0 && (
          <Svg width={width} height={HEIGHT}>
            {[2, 1, 0].map((i) => {
              const lb = low + step * i;
              return <Line key={`l${i}`} x1={0} x2={right} y1={y(lb)} y2={y(lb)} stroke={p.track} strokeWidth={1.5} />;
            })}
            {[2, 1, 0].map((i) => {
              const lb = low + step * i;
              return (
                <SvgText key={`t${i}`} x={right + 6} y={y(lb) + 4} fontFamily={Type.body} fontSize={12} fill={p.soft}>
                  {lb}
                </SvgText>
              );
            })}
            <Path
              d={points.map((pt, i) => `${i ? 'L' : 'M'}${x(pt.day).toFixed(1)} ${y(pt.trend).toFixed(1)}`).join(' ')}
              stroke={p.cal}
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            {points.map((pt) => (
              <Circle key={pt.date} cx={x(pt.day)} cy={y(pt.weight)} r={4} fill={p.card} stroke={p.ink} strokeWidth={2} />
            ))}
            <SvgText x={0} y={122} fontFamily={Type.body} fontSize={12} fill={p.soft}>
              {shortDate(points[0].date)}
            </SvgText>
            <SvgText x={right} y={122} textAnchor="end" fontFamily={Type.body} fontSize={12} fill={p.soft}>
              {last.date === localDateString() ? 'today' : shortDate(last.date)}
            </SvgText>
          </Svg>
        )}
      </View>
    </View>
  );
}

export function ChartKey() {
  const p = usePicnic();
  return (
    <View style={styles.key}>
      <View style={[styles.keyDot, { borderColor: p.ink }]} />
      <Text style={[styles.keyText, { color: p.soft }]}>weigh-ins</Text>
      <View style={[styles.keyLine, { backgroundColor: p.cal }]} />
      <Text style={[styles.keyText, { color: p.soft }]}>trend</Text>
    </View>
  );
}

/** Three whole-number gridlines that hold every point. */
function niceScale(min: number, max: number): { low: number; step: number } {
  for (const step of [2, 5, 10, 20, 50, 100, 250]) {
    const low = Math.floor(min / step) * step;
    if (low + step * 2 >= max) return { low, step };
  }
  return { low: 0, step: 500 };
}

const styles = StyleSheet.create({
  key: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  keyDot: { width: 10, height: 10, borderRadius: 5, borderWidth: 2 },
  keyLine: { width: 16, height: 3, borderRadius: 2, marginLeft: 6 },
  keyText: { fontFamily: Type.body, fontSize: 13 },
});
