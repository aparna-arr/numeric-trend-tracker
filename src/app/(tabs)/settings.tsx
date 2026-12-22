import { ScrollView } from 'react-native';
import { Button, Card, ConfirmButton, Txt } from '../../components/ui.tsx';
import { toCsv } from '../../lib/csv.ts';
import { useData } from '../../lib/data.tsx';
import { exportCsv } from '../../lib/exportCsv';
import { useAction } from '../../lib/useAction.ts';

export default function DataScreen() {
  const { fields, allEntries, today, addSamples, removeSamples } = useData();
  const { run, busy, error } = useAction();
  const hasSamples = fields.some((f) => f.sample);

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Card title="Export">
        <Txt tone="muted">
          Saves all {allEntries.length.toLocaleString('en-US')} entries as a CSV file that opens in Excel, Numbers or Google Sheets.
        </Txt>
        <Button label="Export CSV" disabled={busy || !allEntries.length} onPress={() => run(() => exportCsv(toCsv(fields, allEntries), `trends-${today}.csv`))} />
      </Card>
      <Card title="Sample data">
        <Txt tone="muted">Six months of made-up water, mood, weight and sleep entries, to see what the charts look like. Your own fields are not touched.</Txt>
        {hasSamples
          ? <ConfirmButton label="Remove sample data" confirmLabel="Remove the sample fields and anything logged in them" disabled={busy} onConfirm={() => run(removeSamples)} />
          : <Button kind="plain" label="Add sample data" disabled={busy} onPress={() => run(addSamples)} />}
      </Card>
      <Card title="Where your data lives">
        <Txt tone="muted">Everything stays on this device. There is no account and the app sends nothing anywhere. Deleting the app deletes your entries, so export a copy first.</Txt>
      </Card>
      {error && <Txt tone="danger">{error}</Txt>}
    </ScrollView>
  );
}
