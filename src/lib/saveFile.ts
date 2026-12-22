import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

/** Hands the text to the share sheet as a file. Returns false when the person backs out, where that is known. */
export async function saveFile(text: string, name: string, type: string): Promise<boolean> {
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  file.writeSync(text);
  await Sharing.shareAsync(file.uri, { mimeType: type });
  return true;
}
