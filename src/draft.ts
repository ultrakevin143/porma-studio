import type { PhotoSettings } from './photo';
export type DraftData = {
  assetKey: string; settings: PhotoSettings; source: string; originalSource: string; isDemo: boolean; fileName: string; cutout: boolean;
  counts: Record<string, number>; paperId: string; margin: number; gap: number; cutGuides: boolean; previewSize: string;
};
export type StoredDraft = Omit<DraftData, 'source' | 'originalSource'> & { version: 1; sourceBlob?: Blob; originalBlob?: Blob };
let connection: Promise<IDBDatabase> | undefined;
type EncodedPhoto = { bytes: ArrayBuffer; type: string };
const encodedPhotos = new WeakMap<Blob, Promise<EncodedPhoto>>();
let pendingWrite: Promise<void> = Promise.resolve();
function encodePhoto(blob?: Blob) {
  if (!blob) return Promise.resolve(undefined);
  if (!encodedPhotos.has(blob)) encodedPhotos.set(blob,blob.arrayBuffer().then(bytes => ({ bytes, type:blob.type })));
  return encodedPhotos.get(blob)!;
}
function decodePhoto(value: Blob | EncodedPhoto | undefined) {
  return value instanceof Blob ? value : value?.bytes instanceof ArrayBuffer ? new Blob([value.bytes],{ type:value.type }) : undefined;
}
export function draftDatabase() {
  return connection ||= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('porma-local-draft', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('draft');
    request.onsuccess = () => { request.result.onversionchange = () => { request.result.close(); connection = undefined; }; resolve(request.result); };
    request.onerror = () => { connection = undefined; reject(request.error); };
    request.onblocked = () => reject(new Error('Draft storage is blocked by another tab.'));
  });
}
export async function readDraft(): Promise<StoredDraft | undefined> {
  const db = await draftDatabase();
  return new Promise((resolve, reject) => {
    const request = db.transaction('draft').objectStore('draft').get('current');
    request.onsuccess = () => {
      const raw = request.result as (Omit<StoredDraft,'sourceBlob'|'originalBlob'> & { sourceBlob?: Blob | EncodedPhoto; originalBlob?: Blob | EncodedPhoto }) | undefined;
      let draft = raw ? { ...raw, sourceBlob:decodePhoto(raw.sourceBlob), originalBlob:decodePhoto(raw.originalBlob) } as StoredDraft : undefined;
      // Metadata is a small synchronous journal, so a last-second refresh cannot
      // abort the final edit while the asynchronous image transaction commits.
      try {
        const journal = JSON.parse(localStorage.getItem('porma-draft-edits') || 'null');
        if (draft && journal?.assetKey === draft.assetKey) draft = { ...draft, ...journal };
      } catch { /* IndexedDB remains usable when synchronous storage is blocked. */ }
      if (draft && (draft.version !== 1 || typeof draft.assetKey !== 'string' || !draft.settings || !['original','suit','blazer','tuxedo-men','tuxedo-women'].includes(draft.settings.outfit) || !draft.counts || !['one','two','passport'].every(key => Number.isInteger(draft.counts[key]) && draft.counts[key] >= 0 && draft.counts[key] <= 99) || !Number.isFinite(draft.margin) || draft.margin < 0 || draft.margin > 15 || !Number.isFinite(draft.gap) || draft.gap < 0 || draft.gap > 5 || typeof draft.fileName !== 'string' || typeof draft.isDemo !== 'boolean' || typeof draft.cutout !== 'boolean' || !['one','two','passport'].includes(draft.previewSize) || !['a4','letter','long','photo'].includes(draft.paperId) || (!draft.isDemo && (!(draft.sourceBlob instanceof Blob) || !(draft.originalBlob instanceof Blob))))) { reject(new Error('The saved draft could not be opened.')); return; }
      resolve(draft);
    };
    request.onerror = () => reject(request.error);
  });
}
export function writeDraft(db: IDBDatabase, value?: StoredDraft) {
  // Some WebKit ports fail to persist Blob objects. Typed binary data works in
  // both engines; hydrate back into Blobs when restoring legacy or new drafts.
  // Serialize conversions as well as writes so an older save cannot win a race.
  pendingWrite = pendingWrite.catch(() => {}).then(async () => {
    const record = value ? { ...value, sourceBlob:await encodePhoto(value.sourceBlob), originalBlob:await encodePhoto(value.originalBlob) } : undefined;
    await new Promise<void>((resolve,reject) => {
      const transaction = db.transaction('draft','readwrite');
      const store = transaction.objectStore('draft');
      if (record) store.put(record,'current'); else store.delete('current');
      transaction.oncomplete = () => resolve(); transaction.onerror = () => reject(transaction.error); transaction.onabort = () => reject(transaction.error);
    });
  });
  return pendingWrite;
}

export function journalDraft(value: DraftData) {
  const { source: _source, originalSource: _original, ...metadata } = value;
  try { localStorage.setItem('porma-draft-edits', JSON.stringify(metadata)); } catch { /* Full drafts still save to IndexedDB. */ }
}
