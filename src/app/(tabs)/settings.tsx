import { Platform, ScrollView } from 'react-native';
import { CopyCard } from '../../components/CopyCard';
import { Button, Card, Chips, ConfirmButton, Txt } from '../../components/ui.tsx';
import { toCsv } from '../../lib/csv.ts';
import { useData } from '../../lib/data.tsx';
import { saveFile } from '../../lib/saveFile';
import { TEXT_SIZES, useTextSize } from '../../lib/textSize.tsx';
import { useAction } from '../../lib/useAction.ts';

const web = Platform.OS === 'web';

export default function DataScreen() {
  const { fields, allEntries, today, addSamples, removeSamples, eraseAll } = useData();
  const { run, busy, error } = useAction();
  const { scale, setScale } = useTextSize();
  const hasSamples = fields.some((f) => f.sample);
  const erase = () => run(eraseAll);

  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Card title="Text size">
        <Chips options={TEXT_SIZES} value={scale} onChange={setScale} />
      </Card>
      <Card title="Where your data lives">
        <Txt tone="muted">Everything stays on this device. There is no account, no tracking, and the app sends your entries nowhere.</Txt>
        <Txt tone="muted">
          {web
            ? 'Deleting the app from your home screen deletes your entries. If you use it in a browser tab instead, clearing website data deletes them.'
            : 'Deleting the app deletes your entries, so export a copy first.'}
        </Txt>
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
