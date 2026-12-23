import { Platform, ScrollView } from 'react-native';
import { CopyCard } from '../../components/CopyCard';
import { Button, Card, Chips, ConfirmButton, Txt } from '../../components/ui.tsx';
import { toCsv } from '../../lib/csv.ts';
import { useData } from '../../lib/data.tsx';
import { onDesktop } from '../../lib/desktop.ts';
import { clearSaved, saveFile } from '../../lib/saveFile';
import { safariOnMac } from '../../lib/install';
import { FORM_WIDTH } from '../../lib/layout.ts';
import { TEXT_SIZES, useTextSize } from '../../lib/textSize.tsx';
import { useAction } from '../../lib/useAction.ts';

const web = Platform.OS === 'web';

const whereEntriesLive = onDesktop
  ? "Entries are kept in this app's own file, so clearing a browser does not touch them. Updating or uninstalling the app leaves them in place. To delete them, use Erase everything below."
  : web
    ? 'Each device and browser keeps its own entries. On a phone, deleting the app from the home screen deletes them. On a computer, clearing website data in this browser does.'
    : 'Deleting the app deletes your entries, so save a copy first.';

export default function DataScreen() {
  const { fields, allEntries, today, addSamples, removeSamples, eraseAll } = useData();
  const { run, busy, error } = useAction();
  const { scale, setScale } = useTextSize();
  const hasSamples = fields.some((f) => f.sample);
  const erase = () => run(async () => {
    await eraseAll();
    clearSaved();
  });

  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, gap: 12, maxWidth: FORM_WIDTH + 32 }}>
      <Card title="Text size">
        <Chips options={TEXT_SIZES} value={scale} onChange={setScale} />
      </Card>
      <Card title="Where your data lives">
        <Txt tone="muted">Everything stays on this device. There is no account, no tracking, and the app sends your entries nowhere.</Txt>
        <Txt tone="muted">
          {whereEntriesLive}
        </Txt>
        {safariOnMac && <Txt tone="muted">Safari can also delete them if you don't visit for a week. To avoid that, save a copy below, choose Add to Dock in Safari's File menu, then restore the copy in the app that opens.</Txt>}
        <Txt tone="muted">Anyone who can unlock this device can open the app, so keep a screen lock on.</Txt>
      </Card>
      <CopyCard />
      <Card title="Export to a spreadsheet">
        <Txt tone="muted">
          Saves all {allEntries.length.toLocaleString('en-US')} entries as a CSV file for Excel, Numbers or Google Sheets. The file is not protected.
        </Txt>
        <Button kind={web ? 'plain' : 'primary'} label="Export CSV" disabled={busy || !allEntries.length} onPress={() => run(() => saveFile(toCsv(fields, allEntries), `trends-${today}.csv`, 'text/csv'))} />
      </Card>
      <Card title="Sample data">
        <Txt tone="muted">Six months of made-up water, mood, weight and sleep entries, to see what the charts look like. Your own fields are not touched.</Txt>
        {hasSamples
          ? <ConfirmButton key="remove" label="Remove sample data" confirmLabel="Remove the sample fields and anything logged in them" disabled={busy} onConfirm={() => run(removeSamples)} />
          : <Button kind="plain" label="Add sample data" disabled={busy} onPress={() => run(addSamples)} />}
      </Card>
      {fields.length > 0 && (
        <Card title="Erase everything">
          <Txt tone="muted">Deletes every field and entry from this device.</Txt>
          <ConfirmButton label="Erase everything" confirmLabel={`Erase ${fields.length} fields and ${allEntries.length.toLocaleString('en-US')} entries for good`} disabled={busy} onConfirm={erase} />
        </Card>
      )}
      {error && <Txt tone="danger">{error}</Txt>}
    </ScrollView>
  );
}
