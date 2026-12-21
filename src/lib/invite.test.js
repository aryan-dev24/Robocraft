import { describe, it, expect } from 'vitest';
import {
  generateInviteCode, isValidInviteCode, getOrCreateInviteState,
  parseInviteFromUrl, buildInviteLink, capturePendingInvite, recordActivation,
  evaluateInviteReward, buildShareText, buildWhatsAppUrl, shareInvite,
  drawShareCard, MAX_REWARDED_FRIENDS, INVITE_STORAGE_KEY,
} from './invite';

const memStorage = () => {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    _map: m,
  };
};
const seqBytes = (start = 0) => (n) => Uint8Array.from({ length: n }, (_, i) => start + i);

describe('invite codes', () => {
  it('generates valid, unambiguous codes', () => {
    for (let i = 0; i < 50; i++) expect(isValidInviteCode(generateInviteCode())).toBe(true);
    expect(isValidInviteCode('ABCD2345')).toBe(true);
    expect(isValidInviteCode('ABCD01IL')).toBe(false); // ambiguous chars rejected
    expect(isValidInviteCode('short')).toBe(false);
    expect(isValidInviteCode(null)).toBe(false);
  });
  it('is stable per device and never touches progress keys', () => {
    const s = memStorage();
    s.setItem('robocraft_progress_guest', '{"keep":true}');
    const a = getOrCreateInviteState(s, seqBytes(3));
    const b = getOrCreateInviteState(s, seqBytes(99));
    expect(b.code).toBe(a.code);
    expect(b.deviceId).toBe(a.deviceId);
    expect(s.getItem('robocraft_progress_guest')).toBe('{"keep":true}');
    expect([...s._map.keys()].sort()).toEqual([INVITE_STORAGE_KEY, 'robocraft_progress_guest']);
  });
  it('survives blocked storage without throwing', () => {
    const blocked = { getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); } };
    expect(isValidInviteCode(getOrCreateInviteState(blocked).code)).toBe(true);
  });
});

describe('invite link parsing / capture', () => {
  it('parses only src=invite links with a valid ref', () => {
    expect(parseInviteFromUrl('?src=invite&ref=ABCD2345')).toBe('ABCD2345');
    expect(parseInviteFromUrl('https://aryan-dev24.github.io/Robocraft/?src=invite&ref=abcd2345')).toBe('ABCD2345');
    expect(parseInviteFromUrl('?src=yt&ref=ABCD2345')).toBe(null);
    expect(parseInviteFromUrl('?src=invite&ref=nope')).toBe(null);
    expect(parseInviteFromUrl('')).toBe(null);
  });
  it('builds the canonical invite link', () => {
    expect(buildInviteLink('ABCD2345'))
      .toBe('https://aryan-dev24.github.io/Robocraft/?src=invite&ref=ABCD2345');
  });
  it('self-invite and already-activated users capture nothing', () => {
    const s = memStorage();
    const me = getOrCreateInviteState(s, seqBytes(5));
    expect(capturePendingInvite({ search: `?src=invite&ref=${me.code}`, storage: s })).toBe(null);
    expect(capturePendingInvite({ search: '?src=invite&ref=ABCD2345', storage: s, alreadyActivated: true })).toBe(null);
  });
  it('first invite wins; later links cannot steal the reward', () => {
    const s = memStorage();
    getOrCreateInviteState(s, seqBytes(7));
    expect(capturePendingInvite({ search: '?src=invite&ref=ABCD2345', storage: s })).toBe('ABCD2345');
    expect(capturePendingInvite({ search: '?src=invite&ref=EFGH6789', storage: s })).toBe(null);
  });
});

describe('activation-only reward', () => {
  const setupFriend = () => {
    const s = memStorage();
    getOrCreateInviteState(s, seqBytes(11));
    capturePendingInvite({ search: '?src=invite&ref=ABCD2345', storage: s });
    return s;
  };
  it('clicks/views/signups produce no claim; lesson/quiz produce exactly one', () => {
    const s = setupFriend();
    expect(recordActivation({ type: 'click', storage: s })).toBe(null);
    expect(recordActivation({ type: 'signup', storage: s })).toBe(null);
    const claim = recordActivation({ type: 'lesson', storage: s });
    expect(claim.ref).toBe('ABCD2345');
    expect(claim.event).toBe('lesson');
    expect(recordActivation({ type: 'quiz', storage: s })).toBe(null); // one per device
  });
  it('no pending invite -> no claim (organic users earn nobody a reward)', () => {
    const s = memStorage();
    getOrCreateInviteState(s, seqBytes(13));
    expect(recordActivation({ type: 'quiz', storage: s })).toBe(null);
  });
});

describe('evaluateInviteReward anti-spam', () => {
  const base = { inviterCode: 'ABCD2345', inviterDeviceId: 'inv-dev', inviterAccountId: 'inv-acc' };
  const claim = { ref: 'ABCD2345', deviceId: 'friend-dev', accountId: 'friend-acc', event: 'lesson' };
  it('pays XP + milestone on first activated friend', () => {
    const r = evaluateInviteReward({ ...base, claim, rewardedCount: 0 });
    expect(r.eligible).toBe(true);
    expect(r.xp).toBeGreaterThan(0);
    expect(r.unlocked.map((m) => m.id)).toEqual(['invite_badge_1']);
  });
  it('self-invite by device or account earns nothing', () => {
    expect(evaluateInviteReward({ ...base, claim: { ...claim, deviceId: 'inv-dev' } }).reason).toBe('self_invite');
    expect(evaluateInviteReward({ ...base, claim: { ...claim, accountId: 'inv-acc' } }).reason).toBe('self_invite');
  });
  it('one reward per invited device and per invited account', () => {
    expect(evaluateInviteReward({ ...base, claim, rewardedDeviceIds: ['friend-dev'] }).eligible).toBe(false);
    expect(evaluateInviteReward({ ...base, claim, rewardedAccountIds: ['friend-acc'] }).eligible).toBe(false);
  });
  it('reward cap is enforced', () => {
    const r = evaluateInviteReward({ ...base, claim, rewardedCount: MAX_REWARDED_FRIENDS });
    expect(r).toMatchObject({ eligible: false, reason: 'reward_cap_reached', xp: 0 });
  });
  it('non-activation events and wrong inviter earn nothing', () => {
    expect(evaluateInviteReward({ ...base, claim: { ...claim, event: 'click' } }).eligible).toBe(false);
    expect(evaluateInviteReward({ ...base, claim: { ...claim, ref: 'EFGH6789' } }).eligible).toBe(false);
  });
  it('milestones unlock at 3 and 5', () => {
    expect(evaluateInviteReward({ ...base, claim, rewardedCount: 2 }).unlocked.map((m) => m.id))
      .toEqual(['invite_theme_3']);
    expect(evaluateInviteReward({ ...base, claim, rewardedCount: 4 }).unlocked.map((m) => m.id))
      .toEqual(['invite_badge_5']);
  });
});

describe('share text / WhatsApp / share sheet', () => {
  it('text carries invite link + verified facts only', () => {
    const t = buildShareText({ code: 'ABCD2345', achievement: 'built a smart dustbin' });
    expect(t).toContain('?src=invite&ref=ABCD2345');
    expect(t).toContain('Free for Classes 6–11 + Python, no ads');
    expect(buildWhatsAppUrl(t)).toBe(`https://wa.me/?text=${encodeURIComponent(t)}`);
  });
  it('uses share sheet when available, copy fallback otherwise, never auto-sends', async () => {
    const shared = [];
    expect(await shareInvite({ code: 'ABCD2345', nav: { share: async (p) => shared.push(p) } })).toBe('shared');
    expect(shared[0].url).toContain('ref=ABCD2345');
    let copied = '';
    expect(await shareInvite({ code: 'ABCD2345', nav: {}, clipboard: { writeText: async (t) => { copied = t; } } })).toBe('copied');
    expect(copied).toContain('ref=ABCD2345');
    expect(await shareInvite({ code: 'ABCD2345', nav: { share: async () => { const e = new Error(); e.name = 'AbortError'; throw e; } } })).toBe('cancelled');
  });
});

describe('share card', () => {
  const fakeCanvas = (drawn) => () => {
    const ctx = {
      createLinearGradient: () => ({ addColorStop() {} }),
      fillRect() {}, fillText: (t) => drawn.push(String(t)),
    };
    return { width: 0, height: 0, getContext: () => ctx, toBlob: (cb) => cb(new Blob(['png'])) };
  };
  it('shows no personal name by default, invite link always present', async () => {
    const drawn = [];
    await drawShareCard({ title: 'Quiz complete!', value: '9/10', code: 'ABCD2345', displayName: 'Secret Name' }, fakeCanvas(drawn));
    expect(drawn.join(' ')).not.toContain('Secret Name');
    expect(drawn.join(' ')).toContain('ref=ABCD2345');
  });
  it('shows name only on explicit opt-in', async () => {
    const drawn = [];
    await drawShareCard({ title: 'Done', code: 'ABCD2345', displayName: 'Asha', includeName: true }, fakeCanvas(drawn));
    expect(drawn).toContain('Asha');
  });
});
