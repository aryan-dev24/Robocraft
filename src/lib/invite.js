// RoboCraft invite / share loop — pure logic + tiny storage helpers.
//
// Safety rules baked in here (do not weaken):
// - Sharing is always user-initiated. Nothing in this file sends a message,
//   reads contacts, or notifies anyone. It only builds text/links/cards and
//   hands them to the OS share sheet (or a download/copy fallback).
// - A reward is eligible ONLY when an invited friend activates (completes a
//   first lesson or quiz after arriving via the invite). Clicks, page views
//   and signups earn nothing.
// - Anti-spam caps: at most MAX_REWARDED_FRIENDS rewarded invites per
//   inviter, one reward per invited device AND per invited account, and a
//   self-invite (same code, device, or account) earns nothing.
// - Share cards show NO personal name by default (minors' safety). A name is
//   drawn only when the caller passes includeName === true explicitly.
// - Invite state lives under its OWN storage key. Existing progress keys
//   (robocraft_progress_*, robocraft_class_*) are never read or written, so
//   guest use and saved progress cannot be broken by this feature. Every
//   storage access is wrapped: blocked/full storage degrades to "no invite
//   state", never a crash.
//
// IMPORTANT (honest architecture): a purely on-device app cannot know that a
// friend activated on another phone. recordActivation() therefore produces a
// one-time activation *claim* on the friend's device; the inviter's reward
// must be granted only after that claim is verified server-side (see
// INTEGRATION.md). evaluateInviteReward() is the exact rule set the server
// (or a future sync layer) must apply — it is pure and unit-tested so the
// client and server can share one definition.

export const INVITE_STORAGE_KEY = 'robocraft_invite_v1';
export const CANONICAL_URL = 'https://aryan-dev24.github.io/Robocraft/';
export const MAX_REWARDED_FRIENDS = 10;
export const XP_PER_ACTIVATED_FRIEND = 50;

// Cosmetic, learning-linked milestones only. Nothing here affects marks,
// exam answers, coins-for-answers, or anything with paid value.
export const INVITE_MILESTONES = [
  { friends: 1, id: 'invite_badge_1', kind: 'badge', label: 'Team Builder badge' },
  { friends: 3, id: 'invite_theme_3', kind: 'theme', label: 'Circuit Glow theme' },
  { friends: 5, id: 'invite_badge_5', kind: 'badge', label: 'Class Captain badge + Arena Trail theme' },
];

// Unambiguous alphabet: no 0/O, 1/I/L confusion when a student reads a code aloud.
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const INVITE_CODE_LENGTH = 8;
const CODE_RE = new RegExp(`^[${CODE_ALPHABET}]{${INVITE_CODE_LENGTH}}$`);

export function isValidInviteCode(code) {
  return typeof code === 'string' && CODE_RE.test(code);
}

/**
 * Random, non-sequential invite code. Reveals nothing about the inviter.
 * `randomBytes(n)` is injectable for tests; defaults to crypto.getRandomValues.
 */
export function generateInviteCode(randomBytes) {
  const bytes = new Uint8Array(INVITE_CODE_LENGTH);
  if (typeof randomBytes === 'function') {
    bytes.set(randomBytes(INVITE_CODE_LENGTH));
  } else if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  // 256 % 31 !== 0, so plain modulo is slightly biased; rejection-sample the
  // tail bytes to keep every symbol equally likely. With injected test bytes
  // we simply map deterministically instead of looping forever.
  const limit = 256 - (256 % CODE_ALPHABET.length);
  let out = '';
  for (let i = 0; out.length < INVITE_CODE_LENGTH; i++) {
    const b = bytes[i % bytes.length];
    if (typeof randomBytes !== 'function' && b >= limit) {
      const extra = new Uint8Array(1);
      globalThis.crypto.getRandomValues(extra);
      if (extra[0] < limit) out += CODE_ALPHABET[extra[0] % CODE_ALPHABET.length];
      continue;
    }
    out += CODE_ALPHABET[b % CODE_ALPHABET.length];
  }
  return out;
}

function randomId(randomBytes) {
  const bytes = new Uint8Array(16);
  if (typeof randomBytes === 'function') bytes.set(randomBytes(16));
  else if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(bytes);
  else for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
}

const defaultStorage = () => {
  try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; }
};

function readState(storage) {
  if (!storage) return null;
  try {
    const parsed = JSON.parse(storage.getItem(INVITE_STORAGE_KEY) || 'null');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
  } catch { return null; }
}

function writeState(storage, state) {
  if (!storage) return false;
  try { storage.setItem(INVITE_STORAGE_KEY, JSON.stringify(state)); return true; }
  catch { return false; }
}

/**
 * This device's invite identity: { code, deviceId, pendingRef, claim }.
 * Created lazily on first use; an existing valid code is always kept stable
 * (links a student already shared must keep working).
 */
export function getOrCreateInviteState(storage = defaultStorage(), randomBytes) {
  const existing = readState(storage);
  if (existing && isValidInviteCode(existing.code) && typeof existing.deviceId === 'string') {
    return existing;
  }
  const state = {
    code: generateInviteCode(randomBytes),
    deviceId: randomId(randomBytes),
    pendingRef: null, // invite code this device arrived with (not yet activated)
    claim: null,      // one-time activation claim, once this device activates
    createdAt: new Date().toISOString(),
  };
  writeState(storage, state);
  return state;
}

/** Parse ?src=invite&ref=CODE from a query string / URLSearchParams / URL. */
export function parseInviteFromUrl(input) {
  try {
    const params = input instanceof URLSearchParams
      ? input
      : new URLSearchParams(String(input || '').replace(/^[^?]*\?/, ''));
    if (params.get('src') !== 'invite') return null;
    const ref = (params.get('ref') || '').toUpperCase();
    return isValidInviteCode(ref) ? ref : null;
  } catch { return null; }
}

export function buildInviteLink(code, base = CANONICAL_URL) {
  const clean = String(base).split('?')[0];
  return isValidInviteCode(code) ? `${clean}?src=invite&ref=${code}` : clean;
}

/**
 * Remember that this device arrived via an invite. Returns the stored ref or
 * null. No-ops (returns null) when: no valid ref, it is this device's own
 * code (self-invite), this device already activated before arriving
 * (alreadyActivated — an existing user is not a new invited friend), a claim
 * was already made, or a different pending ref is already stored (first
 * invite wins, so later links cannot steal the reward).
 */
export function capturePendingInvite({ search, storage = defaultStorage(), alreadyActivated = false } = {}) {
  const ref = parseInviteFromUrl(search);
  if (!ref || alreadyActivated) return null;
  const state = getOrCreateInviteState(storage);
  if (ref === state.code) return null; // self-invite earns nothing
  if (state.claim) return null;        // already activated once; one reward per device
  if (state.pendingRef) return state.pendingRef === ref ? ref : null;
  writeState(storage, { ...state, pendingRef: ref, pendingSince: new Date().toISOString() });
  return ref;
}

/**
 * Call when the student completes a lesson or a quiz. If this device arrived
 * via an invite and has not claimed before, returns a one-time activation
 * claim for server verification and stores it so it can never be re-issued.
 * Returns null for clicks/views/signups — only 'lesson' | 'quiz' count.
 */
export function recordActivation({ type, storage = defaultStorage(), accountId = null } = {}) {
  if (type !== 'lesson' && type !== 'quiz') return null;
  const state = readState(storage);
  if (!state || !state.pendingRef || state.claim) return null;
  if (state.pendingRef === state.code) return null; // self-invite, belt and braces
  const claim = {
    ref: state.pendingRef,
    deviceId: state.deviceId,
    accountId: accountId || null,
    event: type,
    activatedAt: new Date().toISOString(),
  };
  writeState(storage, { ...state, claim, pendingRef: null });
  return claim;
}

/**
 * The reward rule, applied where claims are verified (server / sync layer).
 * Pure: given the inviter, a claim, and what has already been rewarded,
 * decide eligibility and what unlocks. Caps and dedupe live here so they
 * cannot be bypassed by editing local storage.
 */
export function evaluateInviteReward({
  inviterCode,
  inviterDeviceId = null,
  inviterAccountId = null,
  claim,
  rewardedDeviceIds = [],
  rewardedAccountIds = [],
  rewardedCount = 0,
} = {}) {
  const deny = (reason) => ({ eligible: false, reason, xp: 0, newCount: rewardedCount, unlocked: [] });
  if (!claim || !isValidInviteCode(claim.ref)) return deny('invalid_claim');
  if (claim.event !== 'lesson' && claim.event !== 'quiz') return deny('not_activated');
  if (claim.ref !== inviterCode) return deny('wrong_inviter');
  if (claim.deviceId && inviterDeviceId && claim.deviceId === inviterDeviceId) return deny('self_invite');
  if (claim.accountId && inviterAccountId && claim.accountId === inviterAccountId) return deny('self_invite');
  if (claim.deviceId && rewardedDeviceIds.includes(claim.deviceId)) return deny('device_already_rewarded');
  if (claim.accountId && rewardedAccountIds.includes(claim.accountId)) return deny('account_already_rewarded');
  if (rewardedCount >= MAX_REWARDED_FRIENDS) return deny('reward_cap_reached');
  const newCount = rewardedCount + 1;
  const unlocked = INVITE_MILESTONES.filter(
    (m) => rewardedCount < m.friends && newCount >= m.friends,
  );
  return { eligible: true, reason: 'activated', xp: XP_PER_ACTIVATED_FRIEND, newCount, unlocked };
}

/** Milestones already earned at a given rewarded-friend count (for UI). */
export function milestonesForCount(count) {
  return INVITE_MILESTONES.map((m) => ({ ...m, earned: count >= m.friends }));
}

/**
 * Pre-filled share text. The student reviews and sends it themselves —
 * nothing is auto-sent. Verified facts only: free, no ads, Classes 6-11.
 */
export function buildShareText({ code, achievement = null } = {}) {
  const link = buildInviteLink(code);
  const hook = achievement
    ? `I just ${achievement} in RoboCraft 🤖`
    : 'I am learning Robotics, AI & Python in RoboCraft 🤖';
  return `${hook} Free for Classes 6–11 + Python, no ads, with Circuit Lab and Robot Arena 3D. Try it: ${link}`;
}

/** WhatsApp deep link with pre-filled text; the user picks who receives it. */
export function buildWhatsAppUrl(text) {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

/**
 * User-initiated share via the OS share sheet, with copy fallback.
 * `nav` / `clipboard` are injectable for tests. Returns
 * 'shared' | 'copied' | 'cancelled' | 'unavailable'. Never sends by itself.
 */
export async function shareInvite({ code, achievement = null, nav, clipboard } = {}) {
  const text = buildShareText({ code, achievement });
  const url = buildInviteLink(code);
  const navigatorLike = nav ?? (typeof navigator !== 'undefined' ? navigator : null);
  if (navigatorLike?.share) {
    try {
      await navigatorLike.share({ title: 'RoboCraft', text, url });
      return 'shared';
    } catch (e) {
      if (e?.name === 'AbortError') return 'cancelled';
      // fall through to copy fallback
    }
  }
  const clip = clipboard ?? (typeof navigator !== 'undefined' ? navigator.clipboard : null);
  if (clip?.writeText) {
    try { await clip.writeText(text); return 'copied'; } catch { /* unavailable */ }
  }
  return 'unavailable';
}

/**
 * Achievement / certificate share card as a PNG Blob (canvas, no libraries).
 * Default: NO personal name. Pass includeName === true plus displayName only
 * if the student explicitly opted in. The invite link is printed on the card
 * so a forwarded image still carries the invite.
 * card: { title, subtitle, value, outOf, code, kind: 'achievement'|'certificate',
 *         displayName, includeName }
 * `createCanvas` is injectable for tests.
 */
export async function drawShareCard(card = {}, createCanvas) {
  const make = createCanvas || (() => document.createElement('canvas'));
  const c = make();
  const W = 1080; const H = 1080;
  c.width = W; c.height = H;
  const g = c.getContext('2d');

  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#061021'); bg.addColorStop(0.55, '#0b2545'); bg.addColorStop(1, '#07172e');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);

  const centre = (text, y, size, color, weight = '700') => {
    g.fillStyle = color;
    g.font = `${weight} ${size}px system-ui, -apple-system, Segoe UI, Roboto, sans-serif`;
    g.textAlign = 'center';
    g.fillText(String(text), W / 2, y);
  };

  centre('ROBOCRAFT', 170, 44, '#22d3ee', '800');
  centre('Robotics · AI · Python — Classes 6–11 + Python', 218, 27, 'rgba(255,255,255,0.6)', '500');
  centre(card.kind === 'certificate' ? 'CERTIFICATE' : 'ACHIEVEMENT', 320, 30, '#fbbf24', '800');
  centre(card.title || 'Lesson complete!', 410, 58, '#ffffff', '800');
  if (card.subtitle) centre(card.subtitle, 468, 30, 'rgba(255,255,255,0.65)', '500');
  if (card.value) centre(card.value, 640, 110, '#ffffff', '800');
  if (card.outOf) centre(card.outOf, 700, 32, 'rgba(255,255,255,0.6)', '600');

  // Minors' safety: name only on explicit opt-in, never by default.
  if (card.includeName === true && card.displayName) {
    centre(card.displayName, 790, 34, 'rgba(255,255,255,0.85)', '600');
  }

  centre('Free · No ads · Circuit Lab · Robot Arena 3D', 900, 28, 'rgba(255,255,255,0.55)', '500');
  centre(buildInviteLink(card.code).replace('https://', ''), 960, 27, '#22d3ee', '600');

  return new Promise((resolve) => c.toBlob((b) => resolve(b), 'image/png'));
}

/**
 * Share the card image through the OS share sheet (user picks the app and
 * recipient), falling back to a download. Returns 'shared'|'downloaded'|'cancelled'.
 */
export async function shareAchievementCard(card = {}, { nav, download } = {}) {
  const blob = await drawShareCard(card);
  const fileName = `robocraft-${card.kind === 'certificate' ? 'certificate' : 'achievement'}.png`;
  const text = buildShareText({ code: card.code, achievement: card.achievement || null });
  const navigatorLike = nav ?? (typeof navigator !== 'undefined' ? navigator : null);
  if (navigatorLike?.canShare && typeof File !== 'undefined') {
    const file = new File([blob], fileName, { type: 'image/png' });
    if (navigatorLike.canShare({ files: [file] })) {
      try {
        await navigatorLike.share({ files: [file], text, title: 'RoboCraft' });
        return 'shared';
      } catch (e) {
        if (e?.name === 'AbortError') return 'cancelled';
      }
    }
  }
  if (typeof download === 'function') { await download(blob, fileName); return 'downloaded'; }
  // Browser fallback: trigger a download of the PNG.
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = fileName; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return 'downloaded';
}
