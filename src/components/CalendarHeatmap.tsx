import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { addMonths, friendlyDay, monthDays, monthLabel, weekday } from '../lib/dates.ts';
import { formatNumber, withUnit } from '../lib/numbers.ts';
import { inkOn, mix, useTheme } from '../lib/theme.ts';
import type { DayValue } from '../lib/types.ts';
import { Txt } from './ui.tsx';

/** One month at a time; stronger colour means a higher value. The scale covers all recorded days. */
export function CalendarHeatmap({ days, color, unit, today }: {
  days: DayValue[]; color: string; unit: string; today: string;
}) {
  const theme = useTheme();
  const [month, setMonth] = useState(days[days.length - 1].day.slice(0, 7));
  const [picked, setPicked] = useState<string | null>(null);

  const byDay = new Map(days.map((d) => [d.day, d.value]));
  const values = days.map((d) => d.value);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const shade = (t: number) => mix(theme.card, color, 0.15 + 0.85 * t);

  const cells = monthDays(month);
  const lead = (weekday(cells[0]) + 6) % 7;
  const step = (n: number) => {
    setMonth(addMonths(month, n));
    setPicked(null);
  };
  const pickedValue = picked ? byDay.get(picked) : undefined;

  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Arrow icon="chevron-back" label="Previous month" onPress={() => step(-1)} disabled={month <= days[0].day.slice(0, 7)} />
        <Txt bold>{monthLabel(month)}</Txt>
        <Arrow icon="chevron-forward" label="Next month" onPress={() => step(1)} disabled={month >= today.slice(0, 7)} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
          <View key={i} style={{ width: `${100 / 7}%`, alignItems: 'center' }}><Txt size={12} tone="muted">{d}</Txt></View>
        ))}
        {Array.from({ length: lead }, (_, i) => <View key={`lead${i}`} style={{ width: `${100 / 7}%` }} />)}
        {cells.map((day) => {
          const value = byDay.get(day);
          const fill = value === undefined ? null : shade(high === low ? 0.6 : (value - low) / (high - low));
          return (
            <Pressable
              key={day}
              accessibilityRole="button"
              accessibilityLabel={`${friendlyDay(day, today)}, ${value === undefined ? 'no entry' : withUnit(value, unit)}`}
              onPress={() => setPicked(day)}
              style={{ width: `${100 / 7}%`, aspectRatio: 1.15, padding: 1.5 }}>
              <View
                style={{
                  flex: 1, borderRadius: 8, alignItems: 'center', justifyContent: 'center',
                  backgroundColor: fill ?? 'transparent',
                  borderWidth: day === picked ? 2 : 0, borderColor: theme.text,
                }}>
                <Txt size={13} tone="muted" style={fill ? { color: inkOn(fill) } : undefined}>{+day.slice(8)}</Txt>
              </View>
            </Pressable>
          );
        })}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <Txt size={14} style={{ flexShrink: 1 }} tone={picked ? 'text' : 'muted'}>
          {picked ? `${friendlyDay(picked, today)}: ${pickedValue === undefined ? 'no entry' : withUnit(pickedValue, unit)}` : 'Tap a day to see its value'}
        </Txt>
        {high > low && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
            <Txt size={12} tone="muted">{formatNumber(low)} </Txt>
            {[0, 0.25, 0.5, 0.75, 1].map((t) => (
              <View key={t} style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: shade(t) }} />
            ))}
            <Txt size={12} tone="muted"> {formatNumber(high)}</Txt>
          </View>
        )}
      </View>
    </View>
  );
}

function Arrow({ icon, label, onPress, disabled }: {
  icon: 'chevron-back' | 'chevron-forward'; label: string; onPress: () => void; disabled: boolean;
}) {
  const theme = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} hitSlop={8} style={{ padding: 8, opacity: disabled ? 0.25 : 1 }}>
      <Ionicons name={icon} size={20} color={theme.text} />
    </Pressable>
  );
}
