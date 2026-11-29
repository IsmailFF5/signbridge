// Sign-language video clips, one per phrase or sign concept.
// Two sources, checked in order:
//   1. clips recorded in the app (kept in this browser's IndexedDB)
//   2. files dropped in the project's videos/ folder: videos/<id>.mp4 or .webm
//      (use this to share the same clips across every phone)

const DB = 'signbridge-clips', STORE = 'clips';
let dbPromise;
const db = () => dbPromise ??= new Promise((resolve, reject) => {
  const req = indexedDB.open(DB, 1);
  req.onupgradeneeded = () => req.result.createObjectStore(STORE);
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => reject(req.error);
});
const tx = async (mode, fn) => {
  const d = await db();
  return new Promise((resolve, reject) => {
    const t = d.transaction(STORE, mode), req = fn(t.objectStore(STORE));
    t.oncomplete = () => resolve(req?.result);
    t.onerror = () => reject(t.error);
  });
};

export const saveClip = (id, blob) => tx('readwrite', s => s.put(blob, id));
export const deleteClip = id => tx('readwrite', s => s.delete(id));
export async function recordedIds() {
  try { return new Set(await tx('readonly', s => s.getAllKeys())); } catch { return new Set(); }
}

const fileCache = new Map();
async function fileUrl(id) {
  if (fileCache.has(id)) return fileCache.get(id);
  let found = null;
  for (const ext of ['mp4', 'webm']) {
    try {
      const r = await fetch('videos/' + id + '.' + ext, { method: 'HEAD' });
      if (r.ok) { found = 'videos/' + id + '.' + ext; break; }
    } catch {}
  }
  fileCache.set(id, found);
  return found;
}

const urls = new Map();
export async function clipUrl(id) {
  try {
    const blob = await tx('readonly', s => s.get(id));
    if (blob) {
      urls.get(id) && URL.revokeObjectURL(urls.get(id));
      const url = URL.createObjectURL(blob);
      urls.set(id, url);
      return url;
    }
  } catch {}
  return fileUrl(id);
}

// Record `ms` milliseconds of the camera stream. Returns a Blob.
export function record(stream, ms) {
  const type = ['video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(t => window.MediaRecorder?.isTypeSupported?.(t));
  const rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
  const chunks = [];
  rec.ondataavailable = e => e.data.size && chunks.push(e.data);
  return new Promise((resolve, reject) => {
    rec.onstop = () => resolve(new Blob(chunks, { type: rec.mimeType || 'video/webm' }));
    rec.onerror = e => reject(e.error);
    rec.start();
    setTimeout(() => rec.state !== 'inactive' && rec.stop(), ms);
  });
}

export const extensionOf = blob => (blob.type.includes('mp4') ? 'mp4' : 'webm');
