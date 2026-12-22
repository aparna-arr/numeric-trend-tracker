import { useColorScheme } from 'react-native';

// Field colours, in an order chosen so neighbours stay distinguishable with colour blindness.
export const COLOR_NAMES = ['Blue', 'Orange', 'Teal', 'Yellow', 'Pink', 'Green', 'Violet', 'Red'];

const light = {
  dark: false,
  page: '#f9f9f9',
  card: '#ffffff',
  text: '#191919',
  muted: '#666666',
  grid: '#e7e7e7',
  axis: '#c2c2c2',
  chip: '#eeeeee',
  danger: '#c02f30',
  good: '#006c10',
  fields: ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'],
};

const dark: typeof light = {
  dark: true,
  page: '#0b0b0b',
  card: '#191919',
  text: '#efefef',
  muted: '#9c9c9c',
  grid: '#303030',
  axis: '#474747',
  chip: '#2a2a2a',
  danger: '#f07a7b',
  good: '#53c556',
  fields: ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef', '#eb6263'],
};

export type Theme = typeof light;

export const useTheme = (): Theme => (useColorScheme() === 'dark' ? dark : light);

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** Blend from one colour to another; amount 0 gives `from`, 1 gives `to`. */
export function mix(from: string, to: string, amount: number): string {
  const b = channels(to);
  return '#' + channels(from).map((a, i) => Math.round(a + (b[i] - a) * amount).toString(16).padStart(2, '0')).join('');
}

/** Near-black or white, whichever has the higher contrast on this fill. */
export function inkOn(fill: string): string {
  const [r, g, b] = channels(fill).map((c) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return 1.05 / (luminance + 0.05) >= (luminance + 0.05) / 0.053 ? '#ffffff' : '#0b0b0b';
}
