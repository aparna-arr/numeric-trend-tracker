import { useState, type ReactNode } from 'react';
import {
  Pressable, StyleSheet, Text, TextInput, View,
  type StyleProp, type TextInputProps, type TextProps, type ViewStyle,
} from 'react-native';
import { useTextSize } from '../lib/textSize.tsx';
import { useTheme } from '../lib/theme.ts';

type TxtProps = TextProps & { size?: number; bold?: boolean; tone?: 'text' | 'muted' | 'danger' | 'good' };

export function Txt({ size = 16, bold, tone = 'text', style, ...rest }: TxtProps) {
  const theme = useTheme();
  const { font } = useTextSize();
  return <Text {...rest} style={[{ fontSize: font(size), color: theme[tone], fontWeight: bold ? '600' : '400' }, style]} />;
}

export function Card({ title, subtitle, children, style }: {
  title?: string; subtitle?: string; children: ReactNode; style?: StyleProp<ViewStyle>;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.grid }, style]}>
      {title && <Txt bold accessibilityRole="header">{title}</Txt>}
      {subtitle && <Txt size={13} tone="muted">{subtitle}</Txt>}
      {children}
    </View>
  );
}

export function Button({ label, onPress, kind = 'primary', disabled }: {
  label: string; onPress: () => void; kind?: 'primary' | 'plain' | 'danger'; disabled?: boolean;
}) {
  const theme = useTheme();
  const { font } = useTextSize();
  const color = kind === 'primary' ? theme.page : kind === 'danger' ? theme.danger : theme.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: kind === 'primary' ? theme.text : theme.chip, opacity: disabled ? 0.4 : pressed ? 0.7 : 1 },
      ]}>
      <Text style={{ color, fontSize: font(16), fontWeight: '600', textAlign: 'center' }}>{label}</Text>
    </Pressable>
  );
}

/** A destructive button that asks for a second tap instead of opening a dialog. */
export function ConfirmButton({ label, confirmLabel, onConfirm, disabled }: {
  label: string; confirmLabel: string; onConfirm: () => void; disabled?: boolean;
}) {
  const [armed, setArmed] = useState(false);
  if (!armed) return <Button kind="danger" label={label} onPress={() => setArmed(true)} disabled={disabled} />;
  return (
    <View style={{ gap: 8 }}>
      <Button kind="danger" label={confirmLabel} onPress={onConfirm} disabled={disabled} />
      <Button kind="plain" label="Keep it" onPress={() => setArmed(false)} disabled={disabled} />
    </View>
  );
}

export function Chips<T extends string | number>({ options, value, onChange, fill }: {
  options: { value: T; label: string; color?: string }[]; value: T | null; onChange: (value: T) => void; fill?: boolean;
}) {
  const theme = useTheme();
  const { font } = useTextSize();
  return (
    <View style={[styles.chips, fill && { flexWrap: 'nowrap' }]}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            hitSlop={4}
            onPress={() => onChange(o.value)}
            style={[styles.chip, fill && { flex: 1, paddingHorizontal: 4 }, { backgroundColor: on ? theme.text : theme.chip }]}>
            {o.color && <View style={[styles.dot, { backgroundColor: o.color }]} />}
            <Text style={{ color: on ? theme.page : theme.text, fontSize: font(15), fontWeight: '500' }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Input({ label, hint, error, ...rest }: TextInputProps & { label: string; hint?: string; error?: string | null }) {
  const theme = useTheme();
  const { font } = useTextSize();
  return (
    <View style={{ gap: 6 }}>
      <Txt size={14} bold>{label}</Txt>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={theme.muted}
        // Keeps entries out of the browser's form history and online spell checkers.
        autoComplete="off"
        spellCheck={false}
        {...rest}
        style={[
          styles.input,
          { fontSize: font(17), color: theme.text, backgroundColor: theme.card, borderColor: error ? theme.danger : theme.axis },
          rest.style,
        ]}
      />
      {(error || hint) && <Txt size={13} tone={error ? 'danger' : 'muted'}>{error || hint}</Txt>}
    </View>
  );
}

export function Dot({ color }: { color: string }) {
  return <View style={[styles.dot, { backgroundColor: color }]} />;
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, padding: 16, gap: 8 },
  button: { minHeight: 50, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 40, borderRadius: 12, paddingHorizontal: 14, flexDirection: 'row', gap: 8,
    alignItems: 'center', justifyContent: 'center',
  },
  dot: { width: 10, height: 10, borderRadius: 5 },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14 },
});
