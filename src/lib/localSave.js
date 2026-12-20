// Guest saves on this device (Circuit Lab builds, 3D designs).
// No account needed: records live in localStorage under the existing keys,
// so builds saved by older versions keep loading. Save must never depend on
// window.prompt — it is blocked or auto-dismissed in several browsers and
// WebViews, which made Save a silent no-op for guests.

const defaultStorage = () => {
  try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; }
};

/** All records under a key; [] when missing/corrupt/blocked. */
export function loadRecords(key, storage = defaultStorage()) {
  if (!storage) return [];
  try {
    const v = JSON.parse(storage.getItem(key) || '[]');
    return Array.isArray(v) ? v : [];
  } catch { return []; }
}

/**
 * Insert or replace (by id) a record and persist the list.
 * @returns {{ ok: boolean, list: object[] }} ok=false when storage refused
 * (full/blocked) — the caller must tell the student, never fail silently.
 */
export function saveRecord(key, record, storage = defaultStorage()) {
  const list = loadRecords(key, storage);
  const i = list.findIndex(r => r.id === record.id);
  if (i >= 0) list[i] = record; else list.push(record);
  if (!storage) return { ok: false, list };
  try {
    storage.setItem(key, JSON.stringify(list));
    return { ok: true, list };
  } catch {
    return { ok: false, list: loadRecords(key, storage) };
  }
}

/** Remove a record by id and persist. Returns the remaining list. */
export function deleteRecord(key, id, storage = defaultStorage()) {
  const list = loadRecords(key, storage).filter(r => r.id !== id);
  try { storage?.setItem(key, JSON.stringify(list)); } catch { /* caller re-reads */ }
  return list;
}
