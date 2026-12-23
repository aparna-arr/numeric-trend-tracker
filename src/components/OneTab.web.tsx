import { useEffect, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { FORM_WIDTH } from '../lib/layout.ts';
import { useTheme } from '../lib/theme.ts';
import { Txt } from './ui.tsx';

/** The entries can be open in one tab at a time, so a second tab waits here and carries on when the first closes. */
export function OneTab({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const [state, setState] = useState<'asking' | 'waiting' | 'ready'>(navigator.locks ? 'asking' : 'ready');

  useEffect(() => {
    if (!navigator.locks) return;
    const stop = new AbortController();
    let release = () => {};
    // Reloading takes a moment to free the lock, so the message is held back briefly.
    const timer = setTimeout(() => setState((s) => (s === 'asking' ? 'waiting' : s)), 700);
    navigator.locks
      .request('trend-tracker-entries', { signal: stop.signal }, () => {
        setState('ready');
        return new Promise<void>((resolve) => (release = resolve));
      })
      .catch(() => {}); // stopped while waiting
    return () => {
      clearTimeout(timer);
      stop.abort();
      release();
    };
  }, []);

  if (state === 'ready') return children;
  if (state === 'asking') return null;
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: theme.page }}>
      <View style={{ maxWidth: FORM_WIDTH, gap: 12 }}>
        <Txt size={22} bold accessibilityRole="header">Trend Tracker is already open</Txt>
        <Txt tone="muted">It is open in another tab or window. Use that one, or close it and this page will continue by itself.</Txt>
      </View>
    </View>
  );
}
