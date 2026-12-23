import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { Button, ConfirmButton, Input, Txt } from '../components/ui.tsx';
import { useData } from '../lib/data.tsx';
import { addDays, formatTime, friendlyDay, nowMinute, parseDay, parseTime } from '../lib/dates.ts';
import { parseNumber } from '../lib/numbers.ts';
import { useTheme } from '../lib/theme.ts';
import { FORM_WIDTH } from '../lib/layout.ts';
import { useAction } from '../lib/useAction.ts';
import { useEscape } from '../lib/useEscape.ts';

export default function LogScreen() {
  const params = useLocalSearchParams<{ fieldId?: string; entryId?: string }>();
  const router = useRouter();
  const { fields, findEntry, saveEntry, removeEntry, today } = useData();
  const { run, busy, error } = useAction();
  useEscape();

  const [existing] = useState(() => (params.entryId ? findEntry(Number(params.entryId)) : undefined));
  const [field] = useState(() => fields.find((f) => f.id === (existing?.fieldId ?? Number(params.fieldId))));
  const [value, setValue] = useState(existing ? String(existing.value) : '');
  const [dayText, setDayText] = useState(existing?.day ?? today);
  const [timeText, setTimeText] = useState(() => {
    if (existing) return existing.minute === null ? '' : formatTime(existing.minute);
    return field?.timed ? formatTime(nowMinute()) : '';
  });
  const [note, setNote] = useState(existing?.note ?? '');

  if (!field) return <View style={{ padding: 24 }}><Txt>This field no longer exists.</Txt></View>;

  const showTime = field.timed || existing?.minute != null;
  const number = parseNumber(value);
  const day = parseDay(dayText);
  const minute = showTime && timeText.trim() ? parseTime(timeText) : null;
  const dayError = !day ? 'Use year-month-day, such as 2026-03-14.' : day > today ? 'This date is in the future.' : null;
  const timeError = showTime && timeText.trim() && minute === null ? 'Use a time such as 8:30 am or 20:30.' : null;
  const valueError = value.trim() && value.trim() !== '-' && number === null ? 'Enter a number.' : null;

  const ready = number !== null && !dayError && !timeError;
  const save = () =>
    ready && run(async () => {
      await saveEntry({ fieldId: field.id, day: day!, minute, value: number!, note: note.trim() }, existing?.id);
      router.back();
    });
  const flipSign = () => setValue((v) => (v.startsWith('-') ? v.slice(1) : `-${v}`));

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={100}>
      <Stack.Screen options={{ title: 'Entry', headerTitle: existing ? `Edit ${field.name} entry` : `Log ${field.name}` }} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, gap: 20, paddingBottom: 48, maxWidth: FORM_WIDTH + 32 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Input
              label={field.unit ? `Value (${field.unit})` : 'Value'}
              value={value}
              onChangeText={setValue}
              inputMode="decimal"
              autoFocus
              onSubmitEditing={save}
              placeholder="0"
              style={{ fontSize: 34, fontWeight: '600', minHeight: 68 }}
            />
          </View>
          {/* Phone decimal keypads have no minus key. */}
          <SquareButton label="Switch between plus and minus" height={68} onPress={flipSign}><Txt size={22}>±</Txt></SquareButton>
        </View>
        {valueError && <Txt size={13} tone="danger" style={{ marginTop: -14 }}>{valueError}</Txt>}

        <View style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
            <SquareButton label="Previous day" disabled={!day} onPress={() => setDayText(addDays(day!, -1))}><Arrow name="chevron-back" /></SquareButton>
            <View style={{ flex: 1 }}>
              <Input label="Date" value={dayText} onChangeText={setDayText} onSubmitEditing={save} inputMode="text" autoCorrect={false} style={{ textAlign: 'center' }} />
            </View>
            <SquareButton label="Next day" disabled={!day || day >= today} onPress={() => setDayText(addDays(day!, 1))}><Arrow name="chevron-forward" /></SquareButton>
          </View>
          <Txt size={13} tone={dayError ? 'danger' : 'muted'} style={{ textAlign: 'center' }}>{dayError ?? friendlyDay(day!, today)}</Txt>
        </View>

        {showTime && (
          <Input label="Time" value={timeText} onChangeText={setTimeText} onSubmitEditing={save} autoCorrect={false} autoCapitalize="none" error={timeError} hint="Leave empty if the time doesn't matter." />
        )}
        <Input label="Note (optional)" value={note} onChangeText={setNote} maxLength={300} multiline style={{ paddingVertical: 12 }} />

        {error && <Txt tone="danger">{error}</Txt>}
        <Button label="Save" onPress={save} disabled={busy || !ready} />
        {existing && (
          <ConfirmButton
            label="Delete entry"
            confirmLabel="Delete this entry for good"
            disabled={busy}
            onConfirm={() => run(async () => { await removeEntry(existing.id); router.back(); })}
          />
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function SquareButton({ label, onPress, disabled, height = 48, children }: {
  label: string; onPress: () => void; disabled?: boolean; height?: number; children: ReactNode;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        width: 52, height, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
        backgroundColor: theme.chip, opacity: disabled ? 0.35 : pressed ? 0.7 : 1,
      })}>
      {children}
    </Pressable>
  );
}

function Arrow({ name }: { name: 'chevron-back' | 'chevron-forward' }) {
  return <Ionicons name={name} size={20} color={useTheme().text} />;
}
