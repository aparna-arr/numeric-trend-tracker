/** Asks for a file and reads it as text. Returns null when the person backs out. */
export function pickFile(maxBytes: number): Promise<string | null> {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.oncancel = () => resolve(null);
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) resolve(null);
      else if (file.size > maxBytes) reject(new Error('this file is too large to be a backup.'));
      else file.text().then(resolve, reject);
    };
    input.click();
  });
}
