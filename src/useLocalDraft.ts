import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { draftDatabase, journalDraft, readDraft, writeDraft } from './draft';
import type { DraftData, StoredDraft } from './draft';

export function useLocalDraft(data: DraftData, restore: (draft: StoredDraft) => void, editing: boolean) {
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState('Opening local draft…');
  const latest = useRef(data); latest.current = data;
  const suppressed = useRef('');
  const sequence = useRef(0), timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const db = useRef<IDBDatabase | null>(null);
  const blobs = useRef(new Map<string, Blob>());
  const signature = JSON.stringify(data);
  useEffect(() => {
    let disposed = false;
    void (async () => {
      try {
        db.current = await draftDatabase();
        const draft = await readDraft();
        if (disposed) return;
        if (draft) restore(draft);
        setStatus(draft ? 'Local draft restored' : 'Draft saves on this device');
      } catch { if (!disposed) { suppressed.current = JSON.stringify(latest.current); setStatus('Draft storage unavailable. Download your work before leaving.'); } }
      if (!disposed) setReady(true);
    })();
    return () => { disposed = true; };
  }, [restore]);
  function snapshot(value: DraftData): StoredDraft | undefined {
    const { source, originalSource, ...fields } = value;
    const sourceBlob = blobs.current.get(source), originalBlob = blobs.current.get(originalSource);
    if ((source.startsWith('blob:') && !sourceBlob) || (originalSource.startsWith('blob:') && !originalBlob)) return;
    return { ...fields, version: 1, sourceBlob, originalBlob };
  }
  useLayoutEffect(() => {
    if (!ready || !db.current || suppressed.current === signature) return;
    const current = ++sequence.current;
    setStatus('Saving local draft…');
    if (!editing) journalDraft(data);
    const save = () => {
      const value = snapshot(latest.current);
      if (!value || !db.current || current !== sequence.current) return;
      void writeDraft(db.current, value).then(() => { if (current === sequence.current) setStatus('Draft saved on this device'); }).catch(() => { if (current === sequence.current) setStatus('Draft could not save. Download your work before leaving.'); });
    };
    const schedule = () => { if (editing) timer.current = setTimeout(save, 350); else save(); };
    // Start the transaction during the committing render when blobs are ready.
    // A completed edit must not wait through a debounce before a refresh.
    if (snapshot(data)) schedule();
    else void (async () => {
      try {
        const sources = [...new Set([data.source, data.originalSource])].filter(url => url.startsWith('blob:'));
        await Promise.all(sources.map(async url => { if (!blobs.current.has(url)) blobs.current.set(url, await (await fetch(url)).blob()); }));
        if (current !== sequence.current) return;
        for (const url of blobs.current.keys()) if (!sources.includes(url)) blobs.current.delete(url);
        schedule();
      } catch { if (current === sequence.current) setStatus('Draft could not save. Download your work before leaving.'); }
    })();
    return () => { ++sequence.current; clearTimeout(timer.current); };
  }, [ready, signature, editing]);
  useEffect(() => {
    const flush = () => {
      if (!db.current || suppressed.current === JSON.stringify(latest.current)) return;
      journalDraft(latest.current);
      const value = snapshot(latest.current);
      if (value) void writeDraft(db.current, value).catch(() => {});
    };
    const hidden = () => { if (document.visibilityState === 'hidden') flush(); };
    window.addEventListener('pagehide', flush); document.addEventListener('visibilitychange', hidden);
    return () => { window.removeEventListener('pagehide', flush); document.removeEventListener('visibilitychange', hidden); };
  }, []);
  async function clear() {
    ++sequence.current; clearTimeout(timer.current); suppressed.current = JSON.stringify(latest.current);
    try { localStorage.removeItem('porma-draft-edits'); } catch { /* Report database deletion below. */ }
    try { await writeDraft(await draftDatabase()); setStatus('Draft deleted. Your next edit saves again.'); }
    catch { suppressed.current = ''; setStatus('Draft could not be deleted. Try again.'); }
  }
  return { ready, status, clear };
}
