// "Report a problem" — content mistakes and AI replies (required by Google Play's
// policy for apps with generative AI). Reports go to Firestore `reports` while
// the student is signed in. A guest's report waits in a queue on the device and
// is flushed automatically when they sign in (see AuthContext) — it is never
// sent while signed out, and it leaves the queue only once Firestore has it.
import { accountsEnabled } from '@/lib/features';
import {
  withReportId, reportDocId, enqueueReport, reportPayload, flushReportQueue,
} from '@/lib/reportQueue';

const QUEUE = 'robocraft_report_queue';
const readQ = () => {
  try {
    const q = JSON.parse(localStorage.getItem(QUEUE) || '[]');
    return Array.isArray(q) ? q : [];
  } catch { return []; }
};
const writeQ = (q) => {
  try { localStorage.setItem(QUEUE, JSON.stringify(q)); return true; } catch { return false; }
};

// One queue operation at a time: the sign-in flush and a report submitted in
// the same moment must not read/write the queue over each other.
let chain = Promise.resolve();
const withQueueLock = (fn) => {
  const run = chain.then(fn, fn);
  chain = run.catch(() => {});
  return run;
};

export const REPORT_KINDS = [
  ['mistake', 'Wrong information / mistake'],
  ['typo', 'Typo or formatting problem'],
  ['ai_wrong', 'AI answer is wrong'],
  ['ai_harmful', 'AI reply is offensive or unsafe'],
  ['bug', 'Something is not working'],
  ['other', 'Something else'],
];

/** Signed-in Firestore context, or null (guest / accounts off / signed out). */
async function sendContext() {
  if (!accountsEnabled) return null;
  const { fb } = await import('@/api/firebase');
  const { db, F, auth } = await fb();
  if (!auth.currentUser) return null;
  return { db, F, uid: auth.currentUser.uid };
}

// The report id is the document id, so re-sending a queued report can never
// create a second copy (the rules allow create, not update). The document
// itself keeps the exact shape it has always had.
async function sendOne(ctx, entry) {
  await ctx.F.setDoc(ctx.F.doc(ctx.db, 'reports', reportDocId(entry)), reportPayload(entry, ctx.uid));
  return true;
}

async function flushLocked() {
  const queue = readQ();
  if (!queue.length) return { sent: 0, remaining: 0 };
  let ctx = null;
  try { ctx = await sendContext(); } catch { /* Firebase unreachable: stay queued */ }
  if (!ctx) return { sent: 0, remaining: queue.length };
  const { sent, remaining } = await flushReportQueue(queue, (entry) => sendOne(ctx, entry), {
    // Persist ids/attempts before each send, so a crash mid-flush retries
    // the same documents instead of creating duplicates.
    onBeforeSend: (pending) => writeQ(pending),
  });
  writeQ(remaining);
  return { sent: sent.length, remaining: remaining.length };
}

/**
 * Send every report queued on this device. Called when sign-in completes
 * (and on app open while already signed in). No-op while signed out;
 * failures stay queued for the next sign-in. Never throws.
 */
export function flushQueuedReports() {
  return withQueueLock(flushLocked).catch(() => ({ sent: 0, remaining: readQ().length }));
}

/** Returns 'sent' or 'queued'. Never throws. */
export function submitReport({ kind, message, context = {} }) {
  return withQueueLock(async () => {
    const entry = withReportId({
      kind: String(kind).slice(0, 20),
      message: String(message || '').slice(0, 1000),
      page: String(context.page || (typeof location !== 'undefined' ? location.pathname : '')).slice(0, 120),
      lessonId: String(context.lessonId || '').slice(0, 40),
      excerpt: String(context.excerpt || '').slice(0, 1500),
      classId: String(context.classId || '').slice(0, 12),
      app: String(import.meta.env?.VITE_APP_VERSION || 'web').slice(0, 20),
      created: new Date().toISOString(),
    });
    let ctx = null;
    try { ctx = await sendContext(); } catch { /* offline: queue below */ }
    if (ctx) {
      try {
        await sendOne(ctx, entry);
        // Signed in and sending works: anything queued earlier goes too.
        await flushLocked();
        return 'sent';
      } catch (e) {
        // Keep the attempt on record: if the write actually landed but the
        // reply was lost, the sign-in flush recognises the retry refusal.
        writeQ(enqueueReport(readQ(), {
          ...entry, _attempts: 1, _lastError: String(e?.code || 'unknown').slice(0, 40),
        }));
        return 'queued';
      }
    }
    writeQ(enqueueReport(readQ(), entry));
    return 'queued';
  }).catch(() => 'queued');
}
