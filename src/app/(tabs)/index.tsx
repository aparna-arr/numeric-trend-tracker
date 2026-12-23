import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Sparkline } from '../../components/TrendChart.tsx';
import { Button, Card, Dot, Txt } from '../../components/ui.tsx';
import { useData } from '../../lib/data.tsx';
import { addDays, friendlyDay } from '../../lib/dates.ts';
import { withUnit } from '../../lib/numbers.ts';
import { inRange, meetsGoal } from '../../lib/stats.ts';
import { safariOnMac } from '../../lib/install';
import { FORM_WIDTH, useWide } from '../../lib/layout.ts';
import { useTextSize } from '../../lib/textSize.tsx';
import { mix, useTheme } from '../../lib/theme.ts';
import type { Field } from '../../lib/types.ts';
import { useAction } from '../../lib/useAction.ts';

export default function TodayScreen() {
  const router = useRouter();
  const { fields, addSamples } = useData();
  const { run, busy, error } = useAction();
  const wide = useWide();

  if (!fields.length) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 12, maxWidth: FORM_WIDTH }}>
        <Txt size={22} bold>What do you want to keep an eye on?</Txt>
        <Txt tone="muted" style={{ marginBottom: 8 }}>
          Add anything you can put a number on, such as water, mood, weight or push-ups. Log it through the day or once per date, and see how it changes.
        </Txt>
        {safariOnMac && (
          <Card title="On a Mac, add this to your Dock first">
            <Txt tone="muted">In Safari's File menu, choose Add to Dock, then open Trend Tracker from there. Safari can delete what you log in a tab if you don't visit for a week.</Txt>
          </Card>
        )}
        <Button label="Add your first field" onPress={() => router.push('/field-form')} />
        <Button kind="plain" label={busy ? 'Adding…' : 'Look around with sample data'} disabled={busy} onPress={() => run(addSamples)} />
        {error && <Txt tone="danger">{error}</Txt>}
      </View>
    );
  }
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
      <View style={wide ? styles.grid : { gap: 12 }}>
        {fields.map((f) => <View key={f.id} style={wide && styles.cell}><FieldCard field={f} /></View>)}
      </View>
      <View style={wide && { width: 240 }}>
        <Button kind="plain" label="Add a field" onPress={() => router.push('/field-form')} />
      </View>
    </ScrollView>
  );
}

function FieldCard({ field }: { field: Field }) {
  const theme = useTheme();
  const stacked = useTextSize().scale > 1.2; // big text needs the width the small chart takes
  const router = useRouter();
  const { today, dailyOf } = useData();
  const days = dailyOf(field.id);
  const latest = days.length ? days[days.length - 1] : undefined;
  const current = latest?.day === today ? latest : undefined;
  const color = theme.fields[field.color];
  const start = addDays(today, -13);

  const headline = current
    ? withUnit(current.value, field.unit)
    : field.combine === 'last' && latest
      ? withUnit(latest.value, field.unit)
      : 'Nothing yet';
  const detail = current
    ? field.combine === 'sum' ? 'so far today' : field.combine === 'avg' && current.count > 1 ? `average of ${current.count} today` : 'today'
    : latest
      ? field.combine === 'last'
        ? friendlyDay(latest.day, today).toLowerCase() === 'yesterday' ? 'yesterday' : `on ${friendlyDay(latest.day, today)}`
        : `${friendlyDay(latest.day, today)}: ${withUnit(latest.value, field.unit)}`
      : 'Press + to log a number';

  return (
    <Card style={{ flexDirection: 'row', alignItems: 'center', paddingRight: 12 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${field.name}, ${headline}, ${detail}. Open trends`}
        onPress={() => router.push({ pathname: '/field/[id]', params: { id: String(field.id) } })}
        style={({ pressed }) => [styles.body, stacked && styles.stacked, pressed && { opacity: 0.6 }]}>
        <View style={[{ gap: 2 }, !stacked && { flex: 1 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Dot color={color} />
            <Txt size={15} numberOfLines={1} style={{ flexShrink: 1 }}>{field.name}</Txt>
          </View>
          <Txt size={24} bold tone={headline === 'Nothing yet' ? 'muted' : 'text'}>{headline}</Txt>
          <Txt size={13} tone="muted">{detail}</Txt>
          {field.goal !== null && field.goal > 0 && field.goalKind === 'min' && field.combine === 'sum' && (
            <GoalMeter value={current?.value ?? 0} field={field} color={color} />
          )}
        </View>
        <Sparkline days={inRange(days, start, today)} kind={field.combine === 'sum' ? 'bar' : 'line'} start={start} end={today} color={color} />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Log ${field.name}`}
        hitSlop={6}
        onPress={() => router.push({ pathname: '/log', params: { fieldId: String(field.id) } })}
        style={({ pressed }) => [styles.add, { backgroundColor: theme.text, opacity: pressed ? 0.7 : 1 }]}>
        <Ionicons name="add" size={26} color={theme.page} />
      </Pressable>
    </Card>
  );
}

function GoalMeter({ value, field, color }: { value: number; field: Field; color: string }) {
  const theme = useTheme();
  const share = Math.max(0, Math.min(1, value / field.goal!));
  return (
    <View style={{ gap: 4, marginTop: 4 }}>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: mix(theme.card, color, 0.2) }}>
        <View style={{ height: 6, borderRadius: 3, width: `${share * 100}%`, backgroundColor: color }} />
      </View>
      <Txt size={13} tone="muted">
        {meetsGoal(value, field) ? 'Goal reached' : `${withUnit(field.goal! - value, field.unit)} to go`}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  cell: { flexGrow: 1, flexBasis: 380, maxWidth: 600 },
  body: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  stacked: { flexDirection: 'column', alignItems: 'stretch' },
  add: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', marginLeft: 4 },
});
