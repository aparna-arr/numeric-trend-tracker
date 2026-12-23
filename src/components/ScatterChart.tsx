import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';
import { hover } from '../lib/hover.ts';
import { friendlyDay } from '../lib/dates.ts';
import { formatAxis, niceTicks, withUnit } from '../lib/numbers.ts';
import type { Pair } from '../lib/stats.ts';
import { useTextSize } from '../lib/textSize.tsx';
import { mix, useTheme } from '../lib/theme.ts';
import type { Field } from '../lib/types.ts';
import { ChartText } from './ChartText.tsx';
import { Txt } from './ui.tsx';

const HEIGHT = 240;
const RIGHT = 20;
const TOP = 10;

/** One dot per day that has both fields. */
export function ScatterChart({ pairs, a, b }: { pairs: Pair[]; a: Field; b: Field }) {
  const theme = useTheme();
  const { chart } = useTextSize();
  const LEFT = chart(42);
  const BOTTOM = chart(24);
  const [width, setWidth] = useState(0);
  const [picked, setPicked] = useState<Pair | null>(null);
  const xTicks = niceTicks(Math.min(...pairs.map((p) => p.x)), Math.max(...pairs.map((p) => p.x)));
  const yTicks = niceTicks(Math.min(...pairs.map((p) => p.y)), Math.max(...pairs.map((p) => p.y)));
  const scale = (v: number, ticks: number[]) => (v - ticks[0]) / (ticks[ticks.length - 1] - ticks[0]);
  const x = (v: number) => LEFT + scale(v, xTicks) * (width - LEFT - RIGHT);
  const y = (v: number) => TOP + (1 - scale(v, yTicks)) * (HEIGHT - TOP - BOTTOM);
  const ink = theme.fields[0];

  const pick = (px: number, py: number) => {
    const gap = (p: Pair) => (x(p.x) - px) ** 2 + (y(p.y) - py) ** 2;
    setPicked(pairs.reduce((best, p) => (gap(p) < gap(best) ? p : best)));
  };

  return (
    <View style={{ gap: 4 }}>
      <Txt size={14} tone={picked ? 'text' : 'muted'}>
        {picked
          ? `${friendlyDay(picked.day)}: ${a.name} ${withUnit(picked.x, a.unit)}, ${b.name} ${withUnit(picked.y, b.unit)}`
          : 'Each dot is one day. Point at or tap one to see it.'}
      </Txt>
      <Txt size={12} tone="muted">↑ {b.name}</Txt>
      <View
        style={{ height: HEIGHT }}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onResponderGrant={(e) => pick(e.nativeEvent.locationX, e.nativeEvent.locationY)}
        onResponderMove={(e) => pick(e.nativeEvent.locationX, e.nativeEvent.locationY)}
        {...hover(pick, () => setPicked(null))}
        accessible
        accessibilityRole="image"
        accessibilityLabel={`${b.name} against ${a.name}, ${pairs.length} days`}>
        {width > 0 && (
          <View style={{ pointerEvents: 'none' }}>
            <Svg width={width} height={HEIGHT}>
              {yTicks.map((t) => <Line key={t} x1={LEFT} x2={width - RIGHT} y1={y(t)} y2={y(t)} stroke={theme.grid} strokeWidth={1} />)}
              {yTicks.map((t) => <ChartText key={t} x={LEFT - 6} y={y(t) + 4} fill={theme.muted} textAnchor="end">{formatAxis(t)}</ChartText>)}
              {xTicks.map((t) => <ChartText key={t} x={x(t)} y={HEIGHT - 6} fill={theme.muted} textAnchor="middle">{formatAxis(t)}</ChartText>)}
              {pairs.map((p) => <Circle key={p.day} cx={x(p.x)} cy={y(p.y)} r={5} fill={mix(theme.card, ink, 0.7)} stroke={theme.card} strokeWidth={1.5} />)}
              {picked && <Circle cx={x(picked.x)} cy={y(picked.y)} r={7} fill={theme.text} stroke={theme.card} strokeWidth={2} />}
            </Svg>
          </View>
        )}
      </View>
      <Txt size={12} tone="muted" style={{ textAlign: 'right' }}>{a.name} →</Txt>
    </View>
  );
}
