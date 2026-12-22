import { ScrollView } from 'react-native';
import { useTheme } from '../lib/theme.ts';
import { Card, Txt } from './ui.tsx';

/** Shown in Safari on an iPhone, before the app is on the home screen. */
export function InstallScreen() {
  const theme = useTheme();
  return (
    <ScrollView style={{ backgroundColor: theme.page }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24, gap: 16 }}>
      <Txt size={26} bold>Add Trend Tracker to your home screen</Txt>
      <Txt tone="muted">It then opens like an app, works offline, and keeps your entries in its own storage, apart from Safari.</Txt>
      <Card>
        <Txt>1. Tap the Share button in Safari. In newer versions it is behind the ••• button.</Txt>
        <Txt>2. Scroll down and tap Add to Home Screen. Leave Open as Web App on if you see it.</Txt>
        <Txt>3. Tap Add, then open Trends from your home screen.</Txt>
      </Card>
      <Txt tone="muted">Nothing can be logged here in Safari, because clearing Safari would delete it.</Txt>
    </ScrollView>
  );
}
