import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { addMonths, friendlyDay, monthDays, monthLabel, weekday } from '../lib/dates.ts';
import { formatNumber, withUnit } from '../lib/numbers.ts';
import { inkOn, mix, useTheme } from '../lib/theme.ts';
import type { DayValue } from '../lib/types.ts';
import { Chips, Txt } from './ui.tsx';
import { YearHeatmap } from './YearHeatmap.tsx';

/** One month or one year at a time; stronger colour means a higher value. The scale covers all recorded days. */
export function CalendarHeatmap({ days, color, unit, today }: {
  days: DayValue[]; color: string; unit: string; today: string;
}) {
  const theme = useTheme();
  const [month, setMonth] = useState(days[days.length - 1].day.slice(0, 7));
  const [view, setView] = useState<'month' | 'year'>('month');
  const [chosen, setPicked] = useState<string | null>(null);
  const [pointedAt, setPointedAt] = useState<string | null>(null); // by a mouse
  const picked = pointedAt ?? chosen;

  const byDay = new Map(days.map((d) => [d.day, d.value]));
  const values = days.map((d) => d.value);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const shade = (t: number) => mix(theme.card, color, 0.15 + 0.85 * t);

  const fillOf = (day: string) => {
    const value = byDay.get(day);
    return value === undefined ? null : shade(high === low ? 0.6 : (value - low) / (high - low));
  };

  // How much of the date the shown period shares: 2026-12 for a month, 2026 for a year.
  const part = view === 'month' ? 7 : 4;
  const cells = monthDays(month);
  const lead = (weekday(cells[0]) + 6) % 7;
  const step = (n: number) => {
    const next = addMonths(month, view === 'month' ? n : n * 12);
    const [first, last] = [days[0].day.slice(0, 7), today.slice(0, 7)];
    setMonth(next < first ? first : next > last ? last : next);
    setPicked(null);
  };
  const pickedValue = picked ? byDay.get(picked) : undefined;

  return (
    <View style={{ gap: 8 }}>
      <Chips fill options={[{ value: 'month', label: 'Month' }, { value: 'year', label: 'Year' }]} value={view} onChange={(v) => setView(v as 'month' | 'year')} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Arrow icon="chevron-back" label={`Previous ${view}`} onPress={() => step(-1)} disabled={month.slice(0, part) <= days[0].day.slice(0, part)} />
        <Txt bold>{view === 'month' ? monthLabel(month) : month.slice(0, 4)}</Txt>
        <Arrow icon="chevron-forward" label={`Next ${view}`} onPress={() => step(1)} disabled={month.slice(0, part) >= today.slice(0, part)} />
      </View>
      {view === 'year' && (
        <YearHeatmap year={month.slice(0, 4)} fillOf={fillOf} picked={picked} onHover={setPointedAt} onPick={(day) => {
          setPicked(day);
          if (day >= days[0].day && day <= today) setMonth(day.slice(0, 7));
        }} />
      )}
      {view === 'month' && <View style={{ flexDirection: 'row', flexWrap: 'wrap', maxWidth: 480 }}>
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
          <View key={i} style={{ width: `${100 / 7}%`, alignItems: 'center' }}><Txt size={12} tone="muted">{d}</Txt></View>
        ))}
        {Array.from({ length: lead }, (_, i) => <View key={`lead${i}`} style={{ width: `${100 / 7}%` }} />)}
        {cells.map((day) => {
          const value = byDay.get(day);
          const fill = fillOf(day);
          return (
            <Pressable
              key={day}
              accessibilityRole="button"
              accessibilityLabel={`${friendlyDay(day, today)}, ${value === undefined ? 'no entry' : withUnit(value, unit)}`}
              onPress={() => setPicked(day)}
              onHoverIn={() => setPointedAt(day)}
              onHoverOut={() => setPointedAt(null)}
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
      </View>}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <Txt size={14} style={{ flexShrink: 1 }} tone={picked ? 'text' : 'muted'}>
          {picked ? `${friendlyDay(picked, today)}: ${pickedValue === undefined ? 'no entry' : withUnit(pickedValue, unit)}` : 'Point at or tap a day to see its value'}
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
