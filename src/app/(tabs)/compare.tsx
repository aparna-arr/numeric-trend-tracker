import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { ScatterChart } from '../../components/ScatterChart.tsx';
import { ZoomableTrend } from '../../components/ZoomableTrend.tsx';
import { Card, Chips, Dot, Txt } from '../../components/ui.tsx';
import { useData } from '../../lib/data.tsx';
import { useWide } from '../../lib/layout.ts';
import { RANGES, rangeStart, type Range } from '../../lib/ranges.ts';
import { correlation, inRange, pairDays, settledDays, type Link } from '../../lib/stats.ts';
import { useTheme } from '../../lib/theme.ts';
import type { Field } from '../../lib/types.ts';

export default function CompareScreen() {
  const theme = useTheme();
  const wide = useWide();
  const { fields, dailyOf, today } = useData();
  const [firstId, setFirst] = useState<number | null>(null);
  const [secondId, setSecond] = useState<number | null>(null);
  const [range, setRange] = useState<Range>('90');

  if (fields.length < 2) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 8 }}>
        <Txt size={20} bold>Compare needs two fields</Txt>
        <Txt tone="muted">Once you track two things, this shows whether they rise and fall together, for example sleep and mood.</Txt>
      </View>
    );
  }

  const a = fields.find((f) => f.id === firstId) ?? fields.find((f) => f.id !== secondId)!;
  const b = fields.find((f) => f.id === secondId && f.id !== a.id) ?? fields.find((f) => f.id !== a.id)!;
  const firstDay = [a, b].map((f) => dailyOf(f.id)[0]?.day ?? today).sort()[0];
  const start = rangeStart(range, today, firstDay);
  const settled = (f: Field) => settledDays(inRange(dailyOf(f.id), start, today), f.combine, today);
  const pairs = pairDays(settled(a), settled(b));

  const chips = (skip: Field) =>
    fields.filter((f) => f.id !== skip.id).map((f) => ({ value: f.id, label: f.name, color: theme.fields[f.color] }));

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Txt size={14} bold>Compare</Txt>
      <Chips options={chips(b)} value={a.id} onChange={(id) => { setFirst(id); setSecond(b.id); }} />
      <Txt size={14} bold>with</Txt>
      <Chips options={chips(a)} value={b.id} onChange={(id) => { setSecond(id); setFirst(a.id); }} />
      <View style={wide && { width: 480 }}><Chips fill options={RANGES} value={range} onChange={setRange} /></View>

      <Card title="Do they go together?">
        <Txt>{describe(correlation(pairs), a, b, pairs.length)}</Txt>
        {pairs.length > 0 && <ScatterChart key={`${a.id}-${b.id}-${range}`} pairs={pairs} a={a} b={b} />}
      </Card>

      <View style={{ flexDirection: wide ? 'row' : 'column', gap: 12 }}>
      {[a, b].map((f) => (
        <Card key={f.id} style={wide && { flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Dot color={theme.fields[f.color]} />
            <Txt bold>{f.name}</Txt>
          </View>
          <ZoomableTrend key={range} field={f} all={dailyOf(f.id)} start={start} today={today} height={140} />
        </Card>
      ))}
      </View>
    </ScrollView>
  );
}

function describe(link: Link | null, a: Field, b: Field, days: number): string {
  if (!link) {
    return days < 10
      ? `There are ${days} days with both ${a.name} and ${b.name} in this period. At least 10 are needed to say anything.`
      : 'One of these never changes in this period, so there is nothing to compare.';
  }
  const basis = `Based on ${days} days.`;
  if (link.kind === 'none') return `No clear link between ${a.name} and ${b.name}. ${basis}`;
  const strength = Math.abs(link.r) >= 0.6 ? 'strong' : 'moderate';
  const pattern = link.kind === 'together' ? 'higher' : 'lower';
  return `On days when ${a.name} is higher, ${b.name} tends to be ${pattern}. The link is ${strength}, and it does not show that one causes the other. ${basis}`;
}
