import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CalendarHeatmap } from '../../components/CalendarHeatmap.tsx';
import { ProfileChart } from '../../components/ProfileChart.tsx';
import { TrendChart } from '../../components/TrendChart.tsx';
import { Button, Card, Chips, Txt } from '../../components/ui.tsx';
import { chartSeries } from '../../lib/chartSeries.ts';
import { useData } from '../../lib/data.tsx';
import { addDays, daysBetween, formatTime, friendlyDay, WEEKDAYS } from '../../lib/dates.ts';
import { formatNumber, formatSigned, withUnit } from '../../lib/numbers.ts';
import { RANGES, rangeName, rangeStart, type Range } from '../../lib/ranges.ts';
import * as stats from '../../lib/stats.ts';
import { useTheme } from '../../lib/theme.ts';
import type { DayValue, Entry, Field } from '../../lib/types.ts';

const PAGE = 20;

export default function FieldScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { fields, entriesOf, dailyOf, today } = useData();
  const [range, setRange] = useState<Range>('30');
  const [shown, setShown] = useState(PAGE);

  const field = fields.find((f) => f.id === Number(id));
  if (!field) return <View style={{ padding: 24 }}><Txt>This field no longer exists.</Txt></View>;

  const entries = entriesOf(field.id);
  const all = dailyOf(field.id);
  const color = theme.fields[field.color];
  const log = () => router.push({ pathname: '/log', params: { fieldId: id } });

  const header = (
    <Stack.Screen
      options={{
        title: 'Trends', // field names stay out of browser history
        headerTitle: field.name,
        headerRight: () => (
          <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${field.name}`} hitSlop={12} onPress={() => router.push({ pathname: '/field-form', params: { id } })} style={{ paddingHorizontal: 12 }}>
            <Txt>Edit</Txt>
          </Pressable>
        ),
      }}
    />
  );

  if (!all.length) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 12 }}>
        {header}
        <Txt size={20} bold>No entries yet</Txt>
        <Txt tone="muted">Log your first number. The chart starts right away, and trends appear after about a week.</Txt>
        <Button label={`Log ${field.name}`} onPress={log} />
      </View>
    );
  }

  const start = rangeStart(range, today, all[0].day);
  const inView = stats.inRange(all, start, today);
  const days = stats.settledDays(inView, field.combine, today);
  const inViewEntries = entries.filter((e) => e.day >= start && e.day <= today);
  const series = chartSeries(field, all, start, today);
  const timeProfile = stats.timeOfDayProfile(inViewEntries, field.combine);
  const profileKind = field.combine === 'sum' ? 'bar' : 'dot';
  const history = stats.chronological(entries).reverse();
  const daily = field.combine === 'sum' ? 'daily total' : field.combine === 'avg' ? 'daily average' : 'daily value';

  return (
    <View style={{ flex: 1 }}>
      {header}
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        <Chips fill options={RANGES} value={range} onChange={setRange} />
        <Summary field={field} days={days} all={all} start={start} range={range} today={today} />

        <Card title="Over time" subtitle={series.weekly ? `Weekly average of the ${daily}` : `The ${daily}`}>
          <TrendChart key={range} {...series} color={color} unit={field.unit} goal={field.goal} />
        </Card>

        {days.length > 0 && (
          <Card title="By day of the week" subtitle={weekdayNote(field, days)}>
            <ProfileChart buckets={stats.weekdayProfile(days)} kind={profileKind} color={color} unit={field.unit} />
          </Card>
        )}

        {timeProfile.some((b) => b.count > 0) && (
          <Card title="By time of day" subtitle={field.combine === 'sum' ? 'Average amount per day in each part of the day' : 'Average reading in each part of the day'}>
            <ProfileChart buckets={timeProfile} kind={profileKind} color={color} unit={field.unit} />
          </Card>
        )}

        <Card title="Calendar" subtitle={`Stronger colour means a higher ${daily}`}>
          <CalendarHeatmap days={all} color={color} unit={field.unit} today={today} />
        </Card>

        <Card title="Entries">
          {history.slice(0, shown).map((e) => <EntryRow key={e.id} entry={e} unit={field.unit} today={today} />)}
          {history.length > shown && <Button kind="plain" label={`Show more (${history.length - shown} left)`} onPress={() => setShown(shown + PAGE * 2)} />}
        </Card>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + 12, backgroundColor: theme.page, borderColor: theme.grid }]}>
        <Button label={`Log ${field.name}`} onPress={log} />
      </View>
    </View>
  );
}

function Summary({ field, days, all, start, range, today }: {
  field: Field; days: DayValue[]; all: DayValue[]; start: string; range: Range; today: string;
}) {
  if (!days.length) return <Card><Txt tone="muted">Nothing logged in the {rangeName(range)}. Try a longer period.</Txt></Card>;

  const values = days.map((d) => d.value);
  const average = stats.mean(values);
  const length = daysBetween(start, today) + 1;
  const before = range === 'all' ? [] : stats.inRange(all, addDays(start, -length), addDays(start, -1));
  const change = before.length >= 3 && days.length >= 3 ? average - stats.mean(before.map((d) => d.value)) : null;
  const met = days.filter((d) => stats.meetsGoal(d.value, field)).length;
  const streak = stats.streak(all, today);

  return (
    <Card>
      <Txt size={14} tone="muted">Average day, {rangeName(range)}</Txt>
      <Txt size={48} bold numberOfLines={1} adjustsFontSizeToFit>{withUnit(average, field.unit)}</Txt>
      {change !== null && (
        <Txt size={14} tone="muted">{formatSigned(change)} {field.unit} compared with the {range === '365' ? 'year' : `${range} days`} before</Txt>
      )}
      <Txt>{trendNote(field, days)}</Txt>
      <View style={styles.tiles}>
        <Tile label="Lowest day" value={formatNumber(Math.min(...values))} />
        <Tile label="Highest day" value={formatNumber(Math.max(...values))} />
        {field.goal !== null
          ? <Tile label="Goal met" value={`${met} of ${days.length}`} />
          : <Tile label="Days logged" value={`${days.length}`} />}
        <Tile label="Logging streak" value={`${streak} ${streak === 1 ? 'day' : 'days'}`} />
      </View>
    </Card>
  );
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ width: '50%', paddingVertical: 6 }}>
      <Txt size={13} tone="muted">{label}</Txt>
      <Txt size={20} bold>{value}</Txt>
    </View>
  );
}

function trendNote(field: Field, days: DayValue[]): string {
  const t = stats.trend(days);
  if (!t) return 'A trend shows here once there are 5 days of entries across a week.';
  if (t.direction === 'flat') return 'Holding steady. Day-to-day changes are bigger than any trend.';
  return `${t.direction === 'up' ? 'Rising' : 'Falling'} by about ${withUnit(Math.abs(t.perWeek), field.unit)} per week.`;
}

function weekdayNote(field: Field, days: DayValue[]): string {
  if (!stats.weekdaysDiffer(days)) return 'Average day for each weekday. No clear weekly pattern.';
  const averages = WEEKDAYS.map((name, i) => ({ name, value: stats.weekdayProfile(days)[(i + 6) % 7].value! }));
  const top = averages.reduce((a, b) => (b.value > a.value ? b : a));
  const bottom = averages.reduce((a, b) => (b.value < a.value ? b : a));
  return `Highest on ${top.name}s, lowest on ${bottom.name}s, on average.`;
}

function EntryRow({ entry, unit, today }: { entry: Entry; unit: string; today: string }) {
  const theme = useTheme();
  const router = useRouter();
  const when = friendlyDay(entry.day, today) + (entry.minute === null ? '' : `, ${formatTime(entry.minute)}`);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${withUnit(entry.value, unit)}, ${when}. Edit`}
      onPress={() => router.push({ pathname: '/log', params: { entryId: String(entry.id) } })}
      style={({ pressed }) => [styles.row, { borderColor: theme.grid, opacity: pressed ? 0.6 : 1 }]}>
      <View style={{ flex: 1 }}>
        <Txt>{when}</Txt>
        {!!entry.note && <Txt size={13} tone="muted">{entry.note}</Txt>}
      </View>
      <Txt bold>{withUnit(entry.value, unit)}</Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tiles: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingVertical: 8, borderTopWidth: StyleSheet.hairlineWidth },
  footer: { paddingHorizontal: 16, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
});
