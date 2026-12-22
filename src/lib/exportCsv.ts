import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

export async function exportCsv(csv: string, name: string): Promise<void> {
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  file.writeSync(csv);
  await Sharing.shareAsync(file.uri, { mimeType: 'text/csv', UTI: 'public.comma-separated-values-text' });
}
