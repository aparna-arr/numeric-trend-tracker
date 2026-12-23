export function clearSaved(): void {} // the browser keeps no copy

export async function saveFile(text: string, name: string, type: string): Promise<boolean> {
  const file = new File([text], name, { type });
  // The share sheet is the dependable way to save a file from an iPhone home screen app.
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return true;
    } catch (e) {
      const reason = e instanceof DOMException ? e.name : '';
      if (reason === 'AbortError') return false; // the person closed the sheet
      if (reason !== 'NotAllowedError') throw e; // refused by the browser: download instead
    }
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return true;
}
