import Ionicons from '@expo/vector-icons/Ionicons';
import { useRef, useState, type ComponentProps } from 'react';
import { Pressable, View } from 'react-native';
import { chartSeries } from '../lib/chartSeries.ts';
import { formatDay } from '../lib/dates.ts';
import { useTheme } from '../lib/theme.ts';
import type { DayValue, Field } from '../lib/types.ts';
import { pan, spanLength, zoom, type Span } from '../lib/zoom.ts';
import { TrendChart, type Pinch } from './TrendChart.tsx';
import { Txt } from './ui.tsx';

/** A trend chart that opens on the chosen period, then zooms by buttons or by pinching and moves back and forth. */
export function ZoomableTrend({ field, all, start, today, goal, height }: {
  field: Field; all: DayValue[]; start: string; today: string; goal?: number | null; height?: number;
}) {
  const theme = useTheme();
  const [span, setSpan] = useState<Span>({ start, end: today });
  const pinchFrom = useRef(span);

  // Zooming out can reach the first entry, or the chosen period if that starts even earlier.
  const first = all.length && all[0].day < start ? all[0].day : start;
  const limits = { start: first, end: today };
  const length = spanLength(span);
  const { weekly, ...series } = chartSeries(field, all, span.start, span.end, today);
  const daily = field.combine === 'sum' ? 'daily total' : field.combine === 'avg' ? 'daily average' : 'daily value';

  const pinch = ({ began, scale, from, to }: Pinch) => {
    if (began) pinchFrom.current = span;
    const zoomed = zoom(pinchFrom.current, 1 / scale, from, limits);
    setSpan(pan(zoomed, Math.round((from - to) * spanLength(zoomed)), limits));
  };
  const step = Math.max(1, Math.round(length / 2));

  return (
    <View style={{ gap: 8 }}>
      <Txt size={13} tone="muted">
        {weekly ? `Weekly average of the ${daily}` : `The ${daily}`}, {formatDay(span.start)} to {formatDay(span.end)}
      </Txt>
      <TrendChart {...series} weekly={weekly} color={theme.fields[field.color]} unit={field.unit} goal={goal} height={height} onPinch={pinch} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Control icon="chevron-back" label="Earlier" disabled={span.start <= limits.start} onPress={() => setSpan(pan(span, -step, limits))} />
        <Control icon="remove" label="Zoom out" disabled={length >= spanLength(limits)} onPress={() => setSpan(zoom(span, 2, 1, limits))} />
        <Control icon="add" label="Zoom in" disabled={length <= 3} onPress={() => setSpan(zoom(span, 0.5, 1, limits))} />
        <Control icon="chevron-forward" label="Later" disabled={span.end >= limits.end} onPress={() => setSpan(pan(span, step, limits))} />
      </View>
    </View>
  );
}

function Control({ icon, label, onPress, disabled }: {
  icon: ComponentProps<typeof Ionicons>['name']; label: string; onPress: () => void; disabled: boolean;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={{ width: 64, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.chip, opacity: disabled ? 0.35 : 1 }}>
      <Ionicons name={icon} size={22} color={theme.text} />
    </Pressable>
  );
}
