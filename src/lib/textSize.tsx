import 'expo-sqlite/localStorage/install';
import { createContext, use, useState, type ReactNode } from 'react';

const KEY = 'text-size';

export const TEXT_SIZES = [
  { value: 1, label: 'Normal' },
  { value: 1.15, label: 'Large' },
  { value: 1.3, label: 'Larger' },
  { value: 1.5, label: 'Largest' },
];

type TextSize = {
  scale: number;
  setScale: (scale: number) => void;
  /** Headings are already big, so they grow half as fast as body text. */
  font: (size: number) => number;
  /** Chart labels sit in fixed slots, so they stop growing before they collide. */
  chart: (size: number) => number;
};

const forScale = (scale: number) => ({
  scale,
  font: (size: number) => size * (size > 20 ? 1 + (scale - 1) / 2 : scale),
  chart: (size: number) => size * Math.min(scale, 1.3),
});

const TextSizeContext = createContext<TextSize>({ ...forScale(1), setScale: () => {} });

export const useTextSize = () => use(TextSizeContext);

function saved(): number {
  try {
    const scale = Number(localStorage.getItem(KEY));
    return TEXT_SIZES.some((s) => s.value === scale) ? scale : 1;
  } catch {
    return 1; // storage is switched off
  }
}

export function TextSizeProvider({ children }: { children: ReactNode }) {
  const [scale, setState] = useState(saved);
  const setScale = (next: number) => {
    setState(next);
    try {
      localStorage.setItem(KEY, String(next));
    } catch {
      // The size still applies until the app closes.
    }
  };
  return <TextSizeContext value={{ ...forScale(scale), setScale }}>{children}</TextSizeContext>;
}
