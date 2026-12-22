/**
 * Parses what someone types on a phone keypad. Commas are ambiguous, so "1,500" is read as
 * one thousand five hundred and "7,5" as seven and a half.
 */
export function parseNumber(text: string): number | null {
  let t = text.trim().replace(/\s/g, '').replace('−', '-');
  if (t.includes(',')) {
    const thousands = /^[-+]?[1-9]\d{0,2}(,\d{3})+(\.\d+)?$/.test(t);
    t = thousands ? t.replace(/,/g, '') : t.replace(',', '.');
  }
  if (!/^[-+]?(\d+\.?\d*|\.\d+)$/.test(t)) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

export function formatNumber(n: number): string {
  const size = Math.abs(n);
  const digits = size >= 1000 ? 0 : size >= 100 ? 1 : 2;
  const text = n.toLocaleString('en-US', { maximumFractionDigits: digits });
  return text === '-0' ? '0' : text.replace('-', '−');
}

export const formatSigned = (n: number) => {
  const text = formatNumber(n);
  return n > 0 && text !== '0' ? `+${text}` : text;
};

export const withUnit = (n: number, unit: string) => (unit ? `${formatNumber(n)} ${unit}` : formatNumber(n));

/** Shorter form for chart axes: 12,000 becomes 12K. */
export function formatAxis(n: number): string {
  const size = Math.abs(n);
  if (size >= 1e6) return `${formatNumber(n / 1e6)}M`;
  if (size >= 1e4) return `${formatNumber(n / 1e3)}K`;
  // Axis steps can be finer than formatNumber's rounding, for example 0.005.
  return size > 0 && size < 0.1 ? String(+n.toPrecision(3)).replace('-', '−') : formatNumber(n);
}

/** Evenly spaced round numbers covering [min, max]. */
export function niceTicks(min: number, max: number, count = 4): number[] {
  if (min === max) {
    const spread = Math.abs(min) * 0.1 || 1;
    min -= spread;
    max += spread;
  }
  const rough = (max - min) / count;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= rough * 0.999)!;
  const first = Math.floor(min / step + 1e-9);
  const last = Math.ceil(max / step - 1e-9);
  return Array.from({ length: last - first + 1 }, (_, i) => +((first + i) * step).toPrecision(12));
}
