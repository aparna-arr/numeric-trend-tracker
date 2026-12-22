import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { formatNumber, formatSigned, withUnit } from '../lib/numbers.ts';
import { periodLabel, periodTick, summarize, type Period, type PeriodSummary } from '../lib/periods.ts';
import { useTheme } from '../lib/theme.ts';
import type { DayValue, Field } from '../lib/types.ts';
import { ProfileChart } from './ProfileChart.tsx';
import { Button, Card, Chips, Txt } from './ui.tsx';

const PERIODS: { value: Period; label: string }[] = [
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'year', label: 'Year' },
];
const CHARTED = 6;

/** Weeks, months or years side by side: the last few as a chart, then each one in numbers, newest first. */
export function PeriodSummaries({ field, days, today }: { field: Field; days: DayValue[]; today: string }) {
  const theme = useTheme();
  const [period, setPeriod] = useState<Period>('week');
  const [shown, setShown] = useState(CHARTED);
  const periods = summarize(days, period, field.combine, today);
  const buckets = periods.slice(-CHARTED).map((p) => ({ label: periodTick(p.start, period), value: p.average, count: p.daysLogged }));

  return (
    <Card title="Summaries" subtitle={`Average day in each ${period}`}>
      <Chips fill options={PERIODS} value={period} onChange={(p) => { setPeriod(p); setShown(CHARTED); }} />
      <ProfileChart buckets={buckets} kind={field.combine === 'sum' ? 'bar' : 'dot'} color={theme.fields[field.color]} unit={field.unit} />
      {periods.map((p, i) => <Row key={p.start} field={field} period={period} summary={p} before={periods[i - 1]} today={today} />).reverse().slice(0, shown)}
      {periods.length > shown && <Button kind="plain" label={`Show more (${periods.length - shown} left)`} onPress={() => setShown(shown + 12)} />}
    </Card>
  );
}

function Row({ field, period, summary: s, before, today }: {
  field: Field; period: Period; summary: PeriodSummary; before?: PeriodSummary; today: string;
}) {
  const theme = useTheme();
  const logged = `${s.daysLogged} ${s.daysLogged === 1 ? 'day' : 'days'} logged`;
  return (
    <View style={[styles.row, { borderColor: theme.grid }]}>
      <View style={styles.line}>
        <Txt style={{ flexShrink: 1 }}>{periodLabel(s.start, period, today)}</Txt>
        <Txt bold>{withUnit(s.average, field.unit)}</Txt>
      </View>
      <Txt size={13} tone="muted">
        {field.combine === 'sum' ? `Total ${withUnit(s.total, field.unit)}, lowest` : 'Lowest'} {formatNumber(s.low)}, highest {formatNumber(s.high)}, {logged}
      </Txt>
      {before && <Txt size={13} tone="muted">{formatSigned(s.average - before.average)} compared with {periodLabel(before.start, period, today)}</Txt>}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { paddingVertical: 10, gap: 2, borderTopWidth: StyleSheet.hairlineWidth },
  line: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 },
});
