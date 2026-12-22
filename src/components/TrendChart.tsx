import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { addDays, dayIndex, daysBetween, formatDay, friendlyDay } from '../lib/dates.ts';
import { formatAxis, niceTicks, withUnit } from '../lib/numbers.ts';
import { mix, useTheme } from '../lib/theme.ts';
import type { DayValue } from '../lib/types.ts';
import { ChartText } from './ChartText.tsx';
import { Dot, Txt } from './ui.tsx';

const LEFT = 42;
const RIGHT = 10;
const TOP = 10;
const BOTTOM = 22;

/** Column with a rounded data end and a square foot on the zero line. */
export function column(x: number, width: number, zero: number, end: number): string {
  const r = Math.min(4, width / 2, Math.abs(zero - end));
  const s = end < zero ? 1 : -1;
  const sweep = end < zero ? 1 : 0;
  return `M${x} ${zero}V${end + s * r}A${r} ${r} 0 0 ${sweep} ${x + r} ${end}H${x + width - r}A${r} ${r} 0 0 ${sweep} ${x + width} ${end + s * r}V${zero}Z`;
}

type Props = {
  days: DayValue[];
  kind: 'bar' | 'line';
  start: string;
  end: string;
  color: string;
  unit: string;
  /** Smoothed line drawn over the daily points. */
  average?: DayValue[];
  goal?: number | null;
  /** True when each value is a week's average, dated by its Monday. */
  weekly?: boolean;
  height?: number;
};

export function TrendChart({ days, kind, start, end, color, unit, average, goal = null, weekly, height = 200 }: Props) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  if (!days.length) return <Txt tone="muted">No entries in this period.</Txt>;

  const values = days.map((d) => d.value).concat(goal ?? []);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const ticks = kind === 'bar' ? niceTicks(Math.min(0, low), Math.max(0, high) || (low < 0 ? 0 : 1)) : niceTicks(low, high);
  const [yMin, yMax] = [ticks[0], ticks[ticks.length - 1]];

  const slots = daysBetween(start, end) + 1;
  const plot = Math.max(0, width - LEFT - RIGHT);
  const span = weekly ? 7 : 1;
  const slot = (plot / slots) * span;
  const x = (day: string) => LEFT + ((daysBetween(start, day) + span / 2) / slots) * plot;
  const y = (v: number) => TOP + (1 - (v - yMin) / (yMax - yMin)) * (height - TOP - BOTTOM);
  const barWidth = Math.min(24, Math.max(1, slot - Math.min(2, slot * 0.3)));

  const current = days.find((d) => d.day === picked) ?? days[days.length - 1];
  const smoothed = average?.find((d) => d.day === current.day);
  const linePath = (points: DayValue[]) => points.map((d, i) => `${i ? 'L' : 'M'}${x(d.day)} ${y(d.value)}`).join('');

  const pick = (touchX: number) => {
    const target = dayIndex(start) + ((touchX - LEFT) / plot) * slots - span / 2;
    const gap = (d: DayValue) => Math.abs(dayIndex(d.day) - target);
    setPicked(days.reduce((best, d) => (gap(d) < gap(best) ? d : best)).day);
  };

  const labelCount = Math.min(4, slots);
  const labels = Array.from({ length: labelCount }, (_, i) =>
    addDays(start, labelCount === 1 ? 0 : Math.round((i * (slots - 1)) / (labelCount - 1))));

  return (
    <View style={{ gap: 6 }}>
      <View
        accessible
        accessibilityLiveRegion="polite"
        style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 8 }}>
        <Txt size={18} bold>{withUnit(current.value, unit)}</Txt>
        <Txt size={14} tone="muted">
          {weekly ? `Week of ${formatDay(current.day)}` : friendlyDay(current.day)}
          {smoothed ? `  ·  7-day average ${withUnit(smoothed.value, unit)}` : ''}
        </Txt>
      </View>

      <View
        style={{ height }}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onResponderGrant={(e) => pick(e.nativeEvent.locationX)}
        onResponderMove={(e) => pick(e.nativeEvent.locationX)}
        accessible
        accessibilityRole="image"
        accessibilityLabel={`Chart from ${formatDay(start)} to ${formatDay(end)}. Lowest ${withUnit(Math.min(...days.map((d) => d.value)), unit)}, highest ${withUnit(Math.max(...days.map((d) => d.value)), unit)}.`}>
        {width > 0 && (
          <View style={{ pointerEvents: 'none' }}>
            <Svg width={width} height={height}>
              {ticks.map((t) => (
                <Line key={t} x1={LEFT} x2={width - RIGHT} y1={y(t)} y2={y(t)} stroke={kind === 'bar' && t === 0 ? theme.axis : theme.grid} strokeWidth={1} />
              ))}
              {ticks.map((t) => (
                <ChartText key={t} x={LEFT - 6} y={y(t) + 4} fill={theme.muted} textAnchor="end">{formatAxis(t)}</ChartText>
              ))}
              {labels.map((day, i) => (
                <ChartText
                  key={day}
                  x={LEFT + ((daysBetween(start, day) + 0.5) / slots) * plot}
                  y={height - 5}
                  fill={theme.muted}
                  textAnchor={i === labels.length - 1 && labels.length > 1 ? 'end' : i === 0 ? 'start' : 'middle'}>
                  {formatDay(day)}
                </ChartText>
              ))}
              {picked && <Line x1={x(current.day)} x2={x(current.day)} y1={TOP} y2={height - BOTTOM} stroke={theme.axis} strokeWidth={1} />}

              {kind === 'bar' && days.map((d) => (
                <Path
                  key={d.day}
                  d={column(x(d.day) - barWidth / 2, barWidth, y(0), y(d.value))}
                  fill={picked && d.day !== current.day ? mix(theme.card, color, 0.55) : color}
                />
              ))}
              {goal !== null && (
                <Line x1={LEFT} x2={width - RIGHT} y1={y(goal)} y2={y(goal)} stroke={theme.muted} strokeWidth={1.5} strokeDasharray="6 4" />
              )}
              {kind === 'line' && average && days.map((d) => (
                <Circle key={d.day} cx={x(d.day)} cy={y(d.value)} r={days.length > 45 ? 2 : 3} fill={mix(theme.card, color, 0.45)} />
              ))}
              {kind === 'line' && (
                <>
                  <Path d={linePath(average ?? days)} stroke={color} strokeWidth={2} fill="none" strokeLinejoin="round" strokeLinecap="round" />
                  <Circle cx={x(current.day)} cy={y(current.value)} r={5} fill={color} stroke={theme.card} strokeWidth={2} />
                </>
              )}
            </Svg>
          </View>
        )}
      </View>

      {(average || goal !== null) && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 4 }}>
          {average && (
            <Key text="Each day"><Dot color={mix(theme.card, color, 0.45)} /></Key>
          )}
          {average && (
            <Key text="7-day average"><View style={{ width: 16, height: 2, backgroundColor: color }} /></Key>
          )}
          {goal !== null && (
            <Key text={`Goal ${withUnit(goal, unit)}`}>
              <Svg width={18} height={2}><Line x1={0} x2={18} y1={1} y2={1} stroke={theme.muted} strokeWidth={2} strokeDasharray="6 4" /></Svg>
            </Key>
          )}
        </View>
      )}
    </View>
  );
}

function Key({ text, children }: { text: string; children: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      {children}
      <Txt size={13} tone="muted">{text}</Txt>
    </View>
  );
}

/** Small unlabelled preview of the last days, for cards. */
export function Sparkline({ days, kind, start, end, color, width = 96, height = 36 }: {
  days: DayValue[]; kind: 'bar' | 'line'; start: string; end: string; color: string; width?: number; height?: number;
}) {
  if (!days.length) return null;
  const slots = daysBetween(start, end) + 1;
  const values = days.map((d) => d.value);
  const low = kind === 'bar' ? Math.min(0, ...values) : Math.min(...values);
  const high = kind === 'bar' ? Math.max(0, ...values) : Math.max(...values);
  const x = (day: string) => 4 + ((daysBetween(start, day) + 0.5) / slots) * (width - 8);
  const y = (v: number) => (high === low ? height / 2 : 4 + (1 - (v - low) / (high - low)) * (height - 8));
  const last = days[days.length - 1];
  return (
    <View style={{ pointerEvents: 'none' }} accessible={false}>
      <Svg width={width} height={height}>
        {kind === 'bar'
          ? days.map((d) => <Path key={d.day} d={column(x(d.day) - 2, 4, high === low ? height - 4 : y(0), y(d.value))} fill={color} />)
          : <>
              <Path d={days.map((d, i) => `${i ? 'L' : 'M'}${x(d.day)} ${y(d.value)}`).join('')} stroke={color} strokeWidth={2} fill="none" strokeLinejoin="round" strokeLinecap="round" />
              <Circle cx={x(last.day)} cy={y(last.value)} r={3.5} fill={color} />
            </>}
      </Svg>
    </View>
  );
}
