import { useState } from 'react';
import { parseBackup, toBackup, type Backup } from '../lib/backup.ts';
import { useData } from '../lib/data.tsx';
import { pickFile } from '../lib/pickFile';
import { saveFile } from '../lib/saveFile';
import { useAction } from '../lib/useAction.ts';
import { Button, Card, Txt } from './ui.tsx';

const MAX_FILE = 50_000_000;

/** Optional: moves everything to another device, or brings it back. The file name never changes, so one copy is enough. */
export function CopyCard() {
  const { fields, allEntries, restore } = useData();
  const { run, busy, error } = useAction();
  const [found, setFound] = useState<Backup | null>(null);
  const [done, setDone] = useState(false);

  const choose = () =>
    run(async () => {
      setDone(false);
      const text = await pickFile(MAX_FILE);
      if (text !== null) setFound(parseBackup(text));
    });

  return (
    <Card title="Save or restore a copy">
      <Txt tone="muted">Optional. Use it to move your entries to another phone, computer or browser, or before you delete the app. The file is not locked, so keep it somewhere private.</Txt>
      {found ? (
        <>
          <Txt>This copy has {found.fields.length} fields and {found.entries.length.toLocaleString('en-US')} entries.</Txt>
          {fields.length > 0 && <Txt tone="danger">It replaces the {fields.length} fields and {allEntries.length.toLocaleString('en-US')} entries here now.</Txt>}
          <Button kind={fields.length ? 'danger' : 'primary'} label={fields.length ? 'Replace everything with this copy' : 'Restore this copy'} disabled={busy} onPress={() => run(async () => { await restore(found); setFound(null); setDone(true); })} />
          <Button kind="plain" label="Cancel" disabled={busy} onPress={() => setFound(null)} />
        </>
      ) : (
        <>
          <Button kind="plain" label="Save a copy" disabled={busy || !fields.length} onPress={() => run(() => saveFile(toBackup(fields, allEntries), 'trend-tracker-copy.json', 'application/json'))} />
          <Button kind="plain" label="Restore from a copy" disabled={busy} onPress={choose} />
        </>
      )}
      {done && <Txt tone="good">Copy restored</Txt>}
      {error && <Txt tone="danger">{error}</Txt>}
    </Card>
  );
}
