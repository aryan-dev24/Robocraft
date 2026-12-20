import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, BookOpen, Gamepad2, Wrench, Coins, Check } from 'lucide-react';
import { useApp } from '@/lib/AppContext';
import { weeklyChallengeStatus, weekId } from '@/lib/gamification';

// The weekly challenge's own page: what it asks, how progress counts, the reward,
// and where to make progress. Weeks run Monday to Sunday in the student's time zone.
export default function WeeklyChallenge() {
  const navigate = useNavigate();
  const { selectedClass, getProgressForClass, claimWeeklyChallenge } = useApp();
  const st = weeklyChallengeStatus(getProgressForClass(selectedClass));
  const ch = st.challenge;
  const pct = Math.min(100, Math.round((st.value / st.target) * 100));
  const daysLeft = 7 - ((new Date().getDay() + 6) % 7);
  const howItCounts = ch.metric === 'xp'
    ? `Earn ${ch.target} XP between Monday and Sunday. XP from any source counts: lessons, quizzes, flashcards, activities and missions.`
    : `Finish ${ch.target} lessons between Monday and Sunday. Each lesson counts once, the first time you finish it this week.`;
  const ways = [
    { label: 'Learn a lesson', to: '/learn', icon: BookOpen },
    { label: 'Robot Arena task', to: '/arena', icon: Gamepad2 },
    { label: 'Circuit Lab', to: '/lab', icon: Wrench },
  ];

  return (
    <div className="max-w-2xl lg:max-w-4xl mx-auto px-4 py-4 space-y-4">
      <button onClick={() => navigate('/')} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-cyan-400 transition-colors">
        <ArrowLeft className="w-3.5 h-3.5" /> Home
      </button>

      <div className="glass-strong rounded-2xl p-5 border border-cyan-500/20">
        <p className="text-[10px] font-bold uppercase tracking-wide text-cyan-400">Weekly challenge · {daysLeft} day{daysLeft === 1 ? '' : 's'} left</p>
        <h1 className="text-xl font-bold mt-1 flex items-center gap-2"><span aria-hidden>{ch.emoji}</span>{ch.name}</h1>
        <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{howItCounts}</p>

        <div className="mt-4 h-2.5 glass rounded-full overflow-hidden">
          <div className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-blue-600 transition-all" style={{ width: `${pct}%` }} />
        </div>
        <div className="flex items-center justify-between mt-2 text-xs">
          <span className="text-muted-foreground">{st.value} / {st.target} {ch.metric === 'xp' ? 'XP' : 'lessons'} this week</span>
          <span className="text-yellow-400 flex items-center gap-1 font-bold"><Coins className="w-3.5 h-3.5" />{ch.coins} coins · {ch.xp} XP reward</span>
        </div>

        <div className="mt-4">
          {st.claimed ? (
            <p className="text-xs font-bold text-green-400 flex items-center gap-1"><Check className="w-3.5 h-3.5" /> Reward claimed for week {weekId()}</p>
          ) : st.done ? (
            <button onClick={() => claimWeeklyChallenge(selectedClass)} className="w-full px-3 py-2.5 rounded-lg bg-gradient-to-r from-yellow-400 to-orange-500 text-black text-xs font-bold">
              Claim reward: +{ch.coins} coins, +{ch.xp} XP
            </button>
          ) : (
            <p className="text-xs text-muted-foreground">The reward can be claimed once the goal is reached.</p>
          )}
        </div>
      </div>

      <div className="glass rounded-2xl p-4">
        <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-400 mb-2">Make progress</h2>
        <div className="grid gap-2">
          {ways.map(w => (
            <button key={w.to} onClick={() => navigate(w.to)} className="flex items-center gap-3 p-3 rounded-xl glass text-left hover:bg-cyan-500/10 transition-colors">
              <w.icon className="w-4 h-4 text-cyan-400" />
              <span className="text-sm">{w.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
