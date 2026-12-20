import { describe, it, expect, vi } from 'vitest';
import {
  makeReportId, withReportId, reportDocId, dedupeQueue, enqueueReport,
  reportPayload, flushReportQueue,
} from './reportQueue';

const report = (id, extra = {}) => ({
  _id: id, kind: 'mistake', message: `msg ${id}`, page: '/lesson', lessonId: 'l1',
  excerpt: '', classId: 'class_9', app: 'web', created: '2026-12-20T00:00:00.000Z', ...extra,
});

describe('report ids', () => {
  it('generates distinct, document-safe ids', () => {
    const ids = new Set(Array.from({ length: 50 }, () => makeReportId()));
    expect(ids.size).toBe(50);
    for (const id of ids) expect(id).toMatch(/^[A-Za-z0-9_-]+$/);
  });
  it('keeps an existing id and assigns one to legacy entries', () => {
    expect(withReportId(report('abc'))._id).toBe('abc');
    expect(withReportId({ kind: 'bug' }, () => 'new-id')._id).toBe('new-id');
    expect(reportDocId(report('abc'))).toBe('r_abc');
    expect(reportDocId({})).toBeNull();
  });
});

describe('dedupe / enqueue', () => {
  it('keeps the first entry per id and keeps id-less legacy entries', () => {
    const q = dedupeQueue([report('a'), report('a', { message: 'copy' }), { kind: 'bug' }, { kind: 'bug' }, null, 'junk']);
    expect(q).toHaveLength(3);
    expect(q[0].message).toBe('msg a');
  });
  it('enqueueing the same report twice stores it once', () => {
    const q = enqueueReport(enqueueReport([], report('a')), report('a'));
    expect(q).toHaveLength(1);
  });
  it('caps the queue, dropping the oldest', () => {
    let q = [];
    for (let i = 0; i < 35; i++) q = enqueueReport(q, report(`r${i}`));
    expect(q).toHaveLength(30);
    expect(q[0]._id).toBe('r5');
  });
});

describe('reportPayload', () => {
  it('is exactly the signed-in report shape; queue bookkeeping stays on device', () => {
    const payload = reportPayload(report('a', { _attempts: 2, _lastError: 'x', extra: 'no' }), 'uid1');
    expect(Object.keys(payload).sort()).toEqual(
      ['app', 'classId', 'created', 'excerpt', 'kind', 'lessonId', 'message', 'page', 'uid']);
    expect(payload.uid).toBe('uid1');
  });
  it('truncates oversized fields to the rules limits', () => {
    const payload = reportPayload(report('a', { message: 'x'.repeat(2000), excerpt: 'y'.repeat(2000) }), 'u');
    expect(payload.message).toHaveLength(1000);
    expect(payload.excerpt).toHaveLength(1500);
  });
});

describe('flushReportQueue', () => {
  it('sends everything and empties the queue on success', async () => {
    const send = vi.fn(async () => true);
    const { sent, remaining } = await flushReportQueue([report('a'), report('b')], send);
    expect(send).toHaveBeenCalledTimes(2);
    expect(sent.map(r => r._id)).toEqual(['a', 'b']);
    expect(remaining).toEqual([]);
  });

  it('keeps the whole queue when every send fails', async () => {
    const send = vi.fn(async () => { throw Object.assign(new Error('offline'), { code: 'unavailable' }); });
    const { sent, remaining } = await flushReportQueue([report('a'), report('b')], send);
    expect(sent).toEqual([]);
    expect(remaining.map(r => r._id)).toEqual(['a', 'b']);
    expect(remaining[0]._attempts).toBe(1);
    expect(remaining[0]._lastError).toBe('unavailable');
  });

  it('partial failure keeps only the reports that did not get through, in order', async () => {
    const send = vi.fn(async (r) => {
      if (r._id === 'b') throw Object.assign(new Error('offline'), { code: 'unavailable' });
      return true;
    });
    const { sent, remaining } = await flushReportQueue([report('a'), report('b'), report('c')], send);
    expect(sent.map(r => r._id)).toEqual(['a', 'c']);
    expect(remaining.map(r => r._id)).toEqual(['b']);
  });

  it('a send resolving false keeps the report queued', async () => {
    const { sent, remaining } = await flushReportQueue([report('a')], async () => false);
    expect(sent).toEqual([]);
    expect(remaining).toHaveLength(1);
  });

  it('never sends the same report id twice in one flush', async () => {
    const send = vi.fn(async () => true);
    const { sent, remaining } = await flushReportQueue([report('a'), report('a')], send);
    expect(send).toHaveBeenCalledTimes(1);
    expect(sent).toHaveLength(1);
    expect(remaining).toEqual([]);
  });

  it('assigns ids to legacy queued reports before sending, and persists attempts first', async () => {
    const persisted = [];
    const send = vi.fn(async () => true);
    const legacy = { kind: 'bug', message: 'old', created: '2026-12-19T00:00:00.000Z' };
    const { sent } = await flushReportQueue([legacy], send, {
      makeId: () => 'legacy1',
      onBeforeSend: (q) => persisted.push(q.map(r => ({ ...r }))),
    });
    expect(sent[0]._id).toBe('legacy1');
    expect(persisted[0][0]).toMatchObject({ _id: 'legacy1', _attempts: 1 });
  });

  it('retry refused as an update after an unknown-outcome attempt counts as delivered', async () => {
    // First attempt: response lost. Second: Firestore refuses the write
    // because the document already exists (rules allow create, not update).
    const queued = [report('a', { _attempts: 1, _lastError: 'unavailable' })];
    const send = vi.fn(async () => { throw Object.assign(new Error('denied'), { code: 'permission-denied' }); });
    const { sent, remaining } = await flushReportQueue(queued, send);
    expect(sent.map(r => r._id)).toEqual(['a']);
    expect(remaining).toEqual([]);
  });

  it('permission refusal on the first attempt keeps the report queued', async () => {
    const send = vi.fn(async () => { throw Object.assign(new Error('denied'), { code: 'permission-denied' }); });
    const first = await flushReportQueue([report('a')], send);
    expect(first.sent).toEqual([]);
    expect(first.remaining[0]._lastError).toBe('permission-denied');
    // Still refused next sign-in (rules not deployed): still kept, not dropped.
    const second = await flushReportQueue(first.remaining, send);
    expect(second.sent).toEqual([]);
    expect(second.remaining).toHaveLength(1);
  });

  it('empty / corrupt queues flush to nothing', async () => {
    const send = vi.fn(async () => true);
    expect(await flushReportQueue([], send)).toEqual({ sent: [], remaining: [] });
    expect(await flushReportQueue(null, send)).toEqual({ sent: [], remaining: [] });
    expect(send).not.toHaveBeenCalled();
  });
});
