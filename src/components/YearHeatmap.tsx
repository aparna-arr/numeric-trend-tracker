import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { hover } from '../lib/hover.ts';
import { monthDays, monthLabel } from '../lib/dates.ts';
import { useTextSize } from '../lib/textSize.tsx';
import { useTheme } from '../lib/theme.ts';
import { ChartText } from './ChartText.tsx';

const ROW = 20;
const TOP = 18;

/** A whole year at once: a row for each month and a column for each date. */
export function YearHeatmap({ year, fillOf, picked, onPick, onHover }: {
  year: string; fillOf: (day: string) => string | null; picked: string | null; onPick: (day: string) => void;
  /** The day under the mouse, or null once it leaves. */
  onHover: (day: string | null) => void;
}) {
  const theme = useTheme();
  const { chart } = useTextSize();
  const [width, setWidth] = useState(0);
  const left = chart(28);
  const cell = Math.max(0, width - left) / 31;
  const months = Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, '0')}`);

  const dayAt = (x: number, y: number) => {
    const days = monthDays(months[Math.min(11, Math.max(0, Math.floor((y - TOP) / ROW)))]);
    return days[Math.min(days.length - 1, Math.max(0, Math.floor((x - left) / cell)))];
  };
  const pick = (x: number, y: number) => onPick(dayAt(x, y));

  return (
    <View
      style={[{ height: TOP + ROW * 12 }, { touchAction: 'pan-y' } as object]}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      onStartShouldSetResponder={() => true}
      onResponderGrant={(e) => pick(e.nativeEvent.locationX, e.nativeEvent.locationY)}
      onResponderMove={(e) => pick(e.nativeEvent.locationX, e.nativeEvent.locationY)}
      {...hover((x, y) => onHover(dayAt(x, y)), () => onHover(null))}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Heatmap of ${year}. Switch to Month to read each day.`}>
      {width > 0 && (
        <View style={{ pointerEvents: 'none' }}>
          <Svg width={width} height={TOP + ROW * 12}>
            {[1, 10, 20, 30].map((n) => (
              <ChartText key={n} x={left + (n - 0.5) * cell} y={11} fill={theme.muted} textAnchor="middle">{n}</ChartText>
            ))}
            {months.map((month, row) => [
              <ChartText key={month} x={0} y={TOP + row * ROW + 14} fill={theme.muted}>{monthLabel(month).slice(0, 3)}</ChartText>,
              ...monthDays(month).map((day, i) => (
                <Rect
                  key={day}
                  x={left + i * cell + 0.75}
                  y={TOP + row * ROW + 1}
                  width={cell - 1.5}
                  height={ROW - 2}
                  rx={2}
                  fill={fillOf(day) ?? theme.chip}
                  stroke={theme.text}
                  strokeWidth={day === picked ? 1.5 : 0}
                />
              )),
            ])}
          </Svg>
        </View>
      )}
    </View>
  );
}
