import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Switch, View } from 'react-native';
import { Button, Chips, ConfirmButton, Input, Txt } from '../components/ui.tsx';
import { useData } from '../lib/data.tsx';
import { parseNumber } from '../lib/numbers.ts';
import { COLOR_NAMES, inkOn, useTheme } from '../lib/theme.ts';
import type { Combine, FieldInput } from '../lib/types.ts';
import { FORM_WIDTH } from '../lib/layout.ts';
import { useAction } from '../lib/useAction.ts';
import { useEscape } from '../lib/useEscape.ts';

const IDEAS: Pick<FieldInput, 'name' | 'unit' | 'combine' | 'timed'>[] = [
  { name: 'Water', unit: 'ml', combine: 'sum', timed: true },
  { name: 'Mood', unit: '/ 10', combine: 'avg', timed: true },
  { name: 'Weight', unit: 'kg', combine: 'last', timed: true },
  { name: 'Sleep', unit: 'hours', combine: 'last', timed: false },
  { name: 'Steps', unit: 'steps', combine: 'last', timed: false },
  { name: 'Coffee', unit: 'cups', combine: 'sum', timed: true },
];

const COMBINE: { value: Combine; label: string; help: string }[] = [
  { value: 'sum', label: 'Add them up', help: 'For amounts that build through the day, such as water or push-ups.' },
  { value: 'avg', label: 'Average them', help: 'For ratings and readings, such as mood or blood pressure.' },
  { value: 'last', label: 'Use the latest', help: 'For one figure per day, such as weight or hours slept.' },
];

export default function FieldForm() {
  const params = useLocalSearchParams<{ id?: string }>();
  const id = params.id === undefined ? undefined : Number(params.id);
  const theme = useTheme();
  const router = useRouter();
  const { fields, entriesOf, saveField, removeField } = useData();
  const { run, busy, error } = useAction();
  useEscape();

  const [existing] = useState(() => fields.find((f) => f.id === id));
  const [name, setName] = useState(existing?.name ?? '');
  const [unit, setUnit] = useState(existing?.unit ?? '');
  const [combine, setCombine] = useState<Combine>(existing?.combine ?? 'sum');
  const [timed, setTimed] = useState(existing?.timed ?? true);
  const [goal, setGoal] = useState(existing?.goal?.toString() ?? '');
  const [goalKind, setGoalKind] = useState(existing?.goalKind ?? 'min');
  const [color, setColor] = useState(() => {
    if (existing) return existing.color;
    const free = theme.fields.findIndex((_, i) => !fields.some((f) => f.color === i));
    return free >= 0 ? free : fields.length % theme.fields.length;
  });

  const goalValue = goal.trim() ? parseNumber(goal) : null;
  const goalError = goal.trim() && goalValue === null ? 'Enter a number, or leave this empty.' : null;
  const count = id === undefined ? 0 : entriesOf(id).length;

  const ready = !!name.trim() && !goalError;
  const save = () =>
    ready && run(async () => {
      await saveField({ name: name.trim(), unit: unit.trim(), color, combine, timed, goal: goalValue, goalKind }, id);
      router.back();
    });
  const remove = () =>
    run(async () => {
      router.dismissTo('/');
      await removeField(id!);
    });

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={100}>
      <Stack.Screen options={{ title: 'Field', headerTitle: existing ? `Edit ${existing.name}` : 'New field' }} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, gap: 20, paddingBottom: 48, maxWidth: FORM_WIDTH + 32 }}>
        {!existing && (
          <View style={{ gap: 8 }}>
            <Txt size={14} bold>Start from an idea, or type your own</Txt>
            <Chips
              options={IDEAS.map((i) => ({ value: i.name, label: i.name }))}
              value={name}
              onChange={(picked) => {
                const idea = IDEAS.find((i) => i.name === picked)!;
                setName(idea.name);
                setUnit(idea.unit);
                setCombine(idea.combine);
                setTimed(idea.timed);
              }}
            />
          </View>
        )}
        <Input label="Name" value={name} onChangeText={setName} onSubmitEditing={save} placeholder="Water" maxLength={40} />
        <Input label="Unit (optional)" value={unit} onChangeText={setUnit} onSubmitEditing={save} placeholder="ml, kg, cups" maxLength={12} autoCapitalize="none" />
        <View style={{ gap: 8 }}>
          <Txt size={14} bold>When a day has several entries</Txt>
          <Chips options={COMBINE} value={combine} onChange={setCombine} />
          <Txt size={13} tone="muted">{COMBINE.find((c) => c.value === combine)!.help}</Txt>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Txt size={14} bold>Record the time of day</Txt>
            <Txt size={13} tone="muted">Turn off to log by date only.</Txt>
          </View>
          <Switch accessibilityLabel="Record the time of day" value={timed} onValueChange={setTimed} trackColor={{ true: theme.fields[color], false: theme.axis }} thumbColor="#ffffff" />
        </View>
        <View style={{ gap: 8 }}>
          <Input label="Daily goal (optional)" value={goal} onChangeText={setGoal} onSubmitEditing={save} inputMode="decimal" placeholder="2000" error={goalError} />
          {goalValue !== null && (
            <Chips options={[{ value: 'min', label: 'At least this' }, { value: 'max', label: 'At most this' }]} value={goalKind} onChange={setGoalKind} />
          )}
        </View>
        <View style={{ gap: 8 }}>
          <Txt size={14} bold>Colour</Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {theme.fields.map((c, i) => (
              <Pressable
                key={c}
                accessibilityRole="button"
                accessibilityLabel={COLOR_NAMES[i]}
                accessibilityState={{ selected: i === color }}
                onPress={() => setColor(i)}
                style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c, alignItems: 'center', justifyContent: 'center' }}>
                {i === color && <Txt bold style={{ color: inkOn(c) }}>✓</Txt>}
              </Pressable>
            ))}
          </View>
        </View>
        {error && <Txt tone="danger">{error}</Txt>}
        <Button label="Save field" onPress={save} disabled={busy || !ready} />
        {existing && (
          <ConfirmButton
            label="Delete field"
            confirmLabel={`Delete ${existing.name} and its ${count} ${count === 1 ? 'entry' : 'entries'} for good`}
            onConfirm={remove}
            disabled={busy}
          />
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
