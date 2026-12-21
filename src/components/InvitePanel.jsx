import React, { useMemo, useState } from 'react';
import { Share2, MessageCircle, Copy, Users, Check } from 'lucide-react';
import {
  getOrCreateInviteState, buildInviteLink, buildShareText, buildWhatsAppUrl,
  shareInvite, milestonesForCount, MAX_REWARDED_FRIENDS,
} from '@/lib/invite';

// "Invite friends" panel for ProgressPage / Settings.
// - Every share is user-initiated (OS share sheet, WhatsApp with pre-filled
//   text the student sends themselves, or copy). No contacts, no auto-send.
// - `activatedFriends` is the server-verified rewarded count (0 until the
//   backend claim check in INTEGRATION.md is wired). The UI never promises a
//   reward for clicks or signups — only for a friend completing a lesson/quiz.
export default function InvitePanel({ activatedFriends = 0, achievement = null }) {
  const [status, setStatus] = useState('');
  const { code } = useMemo(() => getOrCreateInviteState(), []);
  const link = buildInviteLink(code);
  const milestones = milestonesForCount(activatedFriends);

  const onShare = async () => {
    const r = await shareInvite({ code, achievement });
    setStatus(r === 'copied' ? 'Invite text copied — paste it anywhere.' : '');
  };
  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setStatus('Invite link copied.');
    } catch {
      setStatus(link);
    }
  };

  return (
    <section className="rounded-2xl border border-white/10 bg-white/5 p-4 space-y-3" aria-label="Invite friends">
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <Users size={20} /> Invite friends, unlock rewards
      </h2>
      <p className="text-sm opacity-80">
        Share your link. When a friend completes their first lesson or quiz, you earn
        XP — plus a badge at 1 friend, a theme at 3, and more at 5
        (up to {MAX_REWARDED_FRIENDS} rewarded friends). Clicks alone earn nothing.
      </p>

      <div className="flex flex-wrap gap-2">
        <button onClick={onShare} className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2 font-semibold text-white">
          <Share2 size={16} /> Share invite
        </button>
        <a
          href={buildWhatsAppUrl(buildShareText({ code, achievement }))}
          target="_blank" rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 font-semibold text-white"
        >
          <MessageCircle size={16} /> WhatsApp
        </a>
        <button onClick={onCopy} className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-4 py-2 font-semibold">
          <Copy size={16} /> Copy link
        </button>
      </div>

      <p className="break-all text-xs opacity-60">{link}</p>
      {status && <p className="text-sm text-cyan-300" role="status">{status}</p>}

      <ul className="space-y-1 text-sm">
        {milestones.map((m) => (
          <li key={m.id} className={m.earned ? 'opacity-100' : 'opacity-50'}>
            {m.earned ? <Check size={14} className="inline" /> : '○'}{' '}
            {m.friends} activated friend{m.friends > 1 ? 's' : ''} — {m.label}
          </li>
        ))}
      </ul>
      <p className="text-xs opacity-60">
        Activated friends so far: {activatedFriends}. You choose who to send this to —
        RoboCraft never messages anyone for you.
      </p>
    </section>
  );
}
