import { useRef, useState } from 'react';

/** Runs one save or delete at a time, and keeps the message if it fails. */
export function useAction() {
  const running = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(work: () => Promise<unknown>) {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setError(null);
    try {
      await work();
    } catch (e) {
      setError(`That didn't work: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      running.current = false;
      setBusy(false);
    }
  }
  return { run, busy, error };
}
