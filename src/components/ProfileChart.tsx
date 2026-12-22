import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { formatAxis, withUnit } from '../lib/numbers.ts';
import type { Bucket } from '../lib/stats.ts';
import { useTheme } from '../lib/theme.ts';
import { ChartText } from './ChartText.tsx';
import { column } from './TrendChart.tsx';

const HEIGHT = 150;
const TOP = 24;
const BOTTOM = 24;

/**
 * Averages per weekday or part of the day. Amounts are columns from zero. Readings such as weight
 * vary little compared with their size, so they are dots on a zoomed scale, which columns would misstate.
 */
export function ProfileChart({ buckets, kind, color, unit }: {
  buckets: Bucket[]; kind: 'bar' | 'dot'; color: string; unit: string;
}) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const values = buckets.flatMap((b) => (b.value === null ? [] : [b.value]));
  const low = kind === 'bar' ? Math.min(0, ...values) : Math.min(...values);
  const high = kind === 'bar' ? Math.max(0, ...values) : Math.max(...values);
  const slot = width / buckets.length;
  const base = HEIGHT - BOTTOM;
  const y = (v: number) =>
    high === low ? (TOP + base) / 2 : base - (kind === 'dot' ? 10 : 0) - ((v - low) / (high - low)) * (base - TOP - (kind === 'dot' ? 10 : 0));

  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{ height: HEIGHT }}
      accessible
      accessibilityRole="image"
      accessibilityLabel={buckets.map((b) => `${b.label}: ${b.value === null ? 'no entries' : withUnit(b.value, unit)}`).join(', ')}>
      {width > 0 && (
        <Svg width={width} height={HEIGHT}>
          <Line x1={0} x2={width} y1={kind === 'bar' ? y(0) : base} y2={kind === 'bar' ? y(0) : base} stroke={theme.axis} strokeWidth={1} />
          {buckets.map((b, i) => {
            const cx = slot * (i + 0.5);
            const top = b.value === null ? 0 : y(b.value);
            const barWidth = Math.min(24, slot - 6);
            return [
              b.value !== null && kind === 'bar' && (
                <Path key={`m${i}`} d={column(cx - barWidth / 2, barWidth, y(0), top)} fill={color} />
              ),
              b.value !== null && kind === 'dot' && <Circle key={`m${i}`} cx={cx} cy={top} r={6} fill={color} />,
              b.value !== null && (
                <ChartText key={`v${i}`} x={cx} y={(kind === 'bar' ? Math.min(top, y(0)) : top - 4) - 6} fontSize={12} fill={theme.text} textAnchor="middle">
                  {formatAxis(b.value)}
                </ChartText>
              ),
              <ChartText key={`l${i}`} x={cx} y={HEIGHT - 6} fill={theme.muted} textAnchor="middle">{b.label}</ChartText>,
            ];
          })}
        </Svg>
      )}
    </View>
  );
}
