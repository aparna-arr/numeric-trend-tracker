import { chronological } from './stats.ts';
import type { Entry, Field } from './types.ts';

const quote = (text: string) => (/[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text);

const clock = (minute: number) =>
  `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;

export function toCsv(fields: Field[], entries: Entry[]): string {
  const byId = new Map(fields.map((f) => [f.id, f]));
  const rows = chronological(entries).map((e) => {
    const f = byId.get(e.fieldId)!;
    const time = e.minute === null ? '' : clock(e.minute);
    return [quote(f.name), quote(f.unit), e.day, time, String(e.value), quote(e.note)].join(',');
  });
  return ['field,unit,date,time,value,note', ...rows].join('\r\n') + '\r\n';
}
