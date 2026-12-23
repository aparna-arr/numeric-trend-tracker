import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

const folder = () => new Directory(Paths.cache, 'saved');

/** The share sheet needs a real file, which stays in the app's private storage until this removes it. */
export function clearSaved(): void {
  if (folder().exists) folder().delete();
}

/** Hands the text to the share sheet as a file. Returns false when the person backs out, where that is known. */
export async function saveFile(text: string, name: string, type: string): Promise<boolean> {
  clearSaved();
  folder().create();
  const file = new File(folder(), name);
  file.create();
  file.write(text);
  await Sharing.shareAsync(file.uri, { mimeType: type });
  return true;
}
