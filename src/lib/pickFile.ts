import { File } from 'expo-file-system';

/** Asks for a file and reads it as text. Returns null when the person backs out. */
export async function pickFile(maxBytes: number): Promise<string | null> {
  // Any type is allowed, because file managers often do not know that a .json file is JSON.
  const picked = await File.pickFileAsync();
  if (picked.canceled) return null;
  if (picked.result.size > maxBytes) throw new Error('this file is too large to be a backup.');
  return picked.result.text();
}
