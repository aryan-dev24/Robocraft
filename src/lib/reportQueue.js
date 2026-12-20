// Pure queue logic for "Report a problem" (no React, no Firebase, no storage),
// so the flush rules can be unit tested.
//
// A guest's report waits on the device. When the student signs in the queue is
// flushed to Firestore. Each report carries a client-generated id (`_id`, kept
// on the device only — it is NOT part of the Firestore document, whose shape
// the security rules pin down). The id becomes the Firestore document id, so
// sending the same queued report twice can only ever create one document:
// the second write is an update, which the rules refuse.

export const REPORT_QUEUE_LIMIT = 30;

const cleanId = (id) => String(id || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 80);

export function makeReportId() {
  try {
    const uuid = globalThis.crypto?.randomUUID?.();
    if (uuid) return cleanId(uuid);
  } catch { /* fall through */ }
  return cleanId(`${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`);
}

/** The report with a stable id: an existing valid id is kept, never replaced. */
export const withReportId = (report, makeId = makeReportId) => {
  const r = report && typeof report === 'object' ? report : {};
  return cleanId(r._id) ? { ...r, _id: cleanId(r._id) } : { ...r, _id: cleanId(makeId()) };
};

/** Firestore document id for a report, or null when it has no usable id. */
export const reportDocId = (report) => {
  const id = cleanId(report?._id);
  return id ? `r_${id}` : null;
};

/**
 * Drop repeat entries for the same report id (keep the first). Entries with
 * no id yet (queued by an older version) are all kept — they may be distinct
 * reports that simply predate ids.
 */
export function dedupeQueue(queue) {
  const seen = new Set();
  const out = [];
  for (const entry of Array.isArray(queue) ? queue : []) {
    if (!entry || typeof entry !== 'object') continue;
    const id = cleanId(entry._id);
    if (id) {
      if (seen.has(id)) continue;
      seen.add(id);
      out.push({ ...entry, _id: id });
    } else {
      out.push(entry);
    }
  }
  return out;
}

/** Add a report to the queue (deduped, newest kept when the cap is hit). */
export function enqueueReport(queue, report, limit = REPORT_QUEUE_LIMIT) {
  return dedupeQueue([...(Array.isArray(queue) ? queue : []), report]).slice(-limit);
}

const str = (v, n) => String(v ?? '').slice(0, n);

/**
 * Exactly the document stored in Firestore — the same shape a report sent
 * while signed in has always had. Queue bookkeeping (`_id`, `_attempts`,
 * `_lastError`) never leaves the device.
 */
export function reportPayload(report, uid) {
  const r = report || {};
  return {
    kind: str(r.kind, 20),
    message: str(r.message, 1000),
    page: str(r.page, 120),
    lessonId: str(r.lessonId, 40),
    excerpt: str(r.excerpt, 1500),
    classId: str(r.classId, 12),
    app: str(r.app || 'web', 20),
    created: str(r.created, 40),
    uid: String(uid || ''),
  };
}

/**
 * Send every queued report once, in order.
 *
 * `send(entry)` resolves true when the report is stored; resolving false or
 * throwing keeps the report queued. One failure never drops or blocks the
 * rest — the queue that comes back holds exactly the reports that did not
 * get through, so the caller can persist it and try again on next sign-in.
 *
 * `onBeforeSend(queue)` is called with the queue (attempt counts bumped)
 * before each send so the caller can persist it first: if the app dies
 * mid-send, the report is still queued with its id and attempt recorded,
 * and the retry lands on the same Firestore document instead of a copy.
 *
 * A `permission-denied` answer on a retry whose previous attempt ended
 * unknown (network loss, app killed) means the first write did land and
 * this one was refused as an update — that report is delivered, not lost.
 * A permission refusal on the first attempt, or after an earlier permission
 * refusal, is kept queued: the rules may simply not be deployed yet.
 */
export async function flushReportQueue(queue, send, { onBeforeSend, makeId } = {}) {
  let pending = dedupeQueue(queue).map(r => withReportId(r, makeId));
  const sent = [];
  for (const entry of [...pending]) {
    const attempt = { ...entry, _attempts: (Number(entry._attempts) || 0) + 1 };
    pending = pending.map(r => (r._id === attempt._id ? attempt : r));
    try { onBeforeSend?.(pending); } catch { /* persistence is best-effort here */ }
    let delivered = false;
    let failure = null;
    try {
      delivered = (await send(attempt)) === true;
      if (!delivered) failure = { code: 'not-sent' };
    } catch (e) {
      failure = e || { code: 'unknown' };
    }
    if (!delivered && failure?.code === 'permission-denied'
      && attempt._attempts > 1 && entry._lastError !== 'permission-denied') {
      delivered = true; // already stored by the earlier attempt; see above
    }
    if (delivered) {
      sent.push(attempt);
      pending = pending.filter(r => r._id !== attempt._id);
    } else {
      const kept = { ...attempt, _lastError: String(failure?.code || 'unknown').slice(0, 40) };
      pending = pending.map(r => (r._id === kept._id ? kept : r));
    }
  }
  return { sent, remaining: pending };
}
