import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Lightbulb, ListChecks, XCircle, ArrowRight, RotateCcw, Lock } from 'lucide-react';
import { gradeAttempt, wordCount, MAX_ATTEMPTS, MIN_WORDS } from '@/lib/engineering/challengeScore';

// One challenge level. An answer is graded on submit and shows the score. The
// challenge counts as solved only at the stated threshold. The model approach,
// insight and missed points stay hidden until it is solved or attempts run out.
export default function EngineeringChallenge({ challenge, level, solved, attemptsUsed, onAttempt, onReset, onBack, xpReward }) {
  const [answer, setAnswer] = useState('');
  const [selected, setSelected] = useState(null);
  const [result, setResult] = useState(null);
  const [award, setAward] = useState('');

  const lvl = Math.min(4, Math.max(1, level));
  const stage = challenge.levels[lvl - 1];
  const attemptsLeft = Math.max(0, MAX_ATTEMPTS - (attemptsUsed || 0));
  const exhausted = !solved && attemptsLeft === 0;
  const revealed = solved || exhausted || (result && result.solved);
  const canSubmit = stage.type === 'mcq' ? selected !== null : answer.trim().length > 0;
  const canAttempt = solved || attemptsLeft > 0;
  const wordsShort = stage.type === 'reason' && answer.trim().length > 0 && wordCount(answer) < MIN_WORDS;

  const submit = () => {
    if (!canSubmit || !canAttempt) return;
    const g = gradeAttempt(stage, { answer, selected }, challenge);
    const out = onAttempt(g.solved);
    setResult(g);
    if (out?.firstSolve) setAward(`+${xpReward} XP: challenge solved`);
    else if (g.solved && solved) setAward('Already solved. No XP again.');
    else setAward('');
  };

  const tryAgain = () => { setResult(null); setAward(''); setSelected(null); };

  const missed = challenge.missed || [];
  const coveredIds = new Set((result?.covered || []).map(m => m.point));
  const notCovered = missed.filter(m => !coveredIds.has(m.point));
  const pointsLeft = result ? Math.max(0, result.needed - result.covered.length) : null;

  return (
    <div className="max-w-2xl mx-auto px-4 py-4 space-y-4">
      <button onClick={onBack} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-cyan-400 transition-colors">
        <ArrowLeft className="w-3.5 h-3.5" /> All Challenges
      </button>

      {/* Scenario */}
      <div className="glass-strong rounded-2xl p-4 animate-slide-up">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] glass px-2 py-0.5 rounded-full text-purple-400 font-medium">{challenge.area}</span>
          <span className="text-[10px] glass px-2 py-0.5 rounded-full text-cyan-400 font-medium">Level {lvl}</span>
        </div>
        <h1 className="text-lg font-bold mb-1">{challenge.title}</h1>
        <p className="text-sm text-muted-foreground leading-relaxed">{challenge.scenario}</p>
        {solved && <p className="text-[11px] text-green-400 font-semibold mt-2 flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> Solved</p>}
      </div>

      {/* Question */}
      <div className="glass-strong rounded-2xl p-4 animate-slide-up" style={{ animationDelay: '0.03s' }}>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-bold text-cyan-400 uppercase tracking-wider">Problem</h3>
          <span className="text-[10px] text-muted-foreground">{solved ? 'Solved: practice only' : `Attempts left: ${attemptsLeft} of ${MAX_ATTEMPTS}`}</span>
        </div>
        <p className="text-sm text-foreground/90 mb-3">{stage.question}</p>

        {stage.type === 'mcq' && (
          <div className="space-y-2">
            {stage.options.map((opt, i) => (
              <button key={i} onClick={() => !exhausted && !result?.solved && setSelected(i)} disabled={exhausted || result?.solved}
                className={`w-full text-left px-3 py-2.5 rounded-xl text-sm transition-all ${selected === i ? 'bg-cyan-500/20 border border-cyan-400 text-cyan-300' : 'glass border border-transparent text-foreground/85 hover:bg-cyan-500/5'}`}>
                <span className="font-bold mr-2">{String.fromCharCode(65 + i)}.</span>{opt}
              </button>
            ))}
          </div>
        )}

        {stage.type === 'reason' && (
          <div className="space-y-2">
            <textarea value={answer} onChange={e => setAnswer(e.target.value)} rows={5} disabled={exhausted || result?.solved}
              placeholder="Reason through the problem. Describe what you would check, measure, and change…"
              className="w-full glass rounded-xl p-3 text-sm text-foreground/90 placeholder:text-muted-foreground/60 outline-none border border-cyan-500/10 focus:border-cyan-400/40 resize-none" />
            <p className="text-[10px] text-muted-foreground">Write at least {MIN_WORDS} words. There is no single correct answer, but a solution needs {result ? result.needed : Math.ceil(missed.length / 2)} of the {missed.length} key points.</p>
            {wordsShort && <p className="text-[10px] text-amber-500">Add more words. Full sentences are needed to solve this.</p>}
          </div>
        )}

        {canAttempt && !result?.solved && (
          <button onClick={submit} disabled={!canSubmit}
            className="w-full mt-3 px-3 py-2.5 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-xs font-bold disabled:opacity-40">
            {stage.type === 'mcq' ? 'Check my answer' : 'Check my reasoning'}
          </button>
        )}

        {/* Result of the last attempt: the score comes first, always */}
        {result && (
          <div className="mt-3 space-y-2 animate-fade-in">
            <div className={`glass rounded-xl p-3 text-xs space-y-1 ${result.solved ? 'text-green-400' : 'text-amber-500'}`}>
              <p className="font-bold flex items-center gap-1.5">
                {result.solved ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                {stage.type === 'mcq'
                  ? (result.correct ? 'Correct. Solved.' : 'Not quite. Try another option.')
                  : (result.solved ? 'Solved. You covered enough key points.' : `Not solved yet. You covered ${result.covered.length} of ${result.total} key points; ${result.needed} are needed.`)}
              </p>
              {stage.type === 'reason' && !result.solved && pointsLeft > 0 && (
                <p className="text-foreground/75">{pointsLeft} more key point{pointsLeft === 1 ? '' : 's'} to cover. Keep the sentences you have and add to them.</p>
              )}
              {award && <p className="text-green-400 font-semibold">{award}</p>}
            </div>
            {!result.solved && !exhausted && (
              <button onClick={tryAgain} className="w-full px-3 py-2.5 rounded-lg glass text-cyan-400 text-xs font-bold flex items-center justify-center gap-1.5">
                <RotateCcw className="w-3.5 h-3.5" /> Try again ({attemptsLeft} left)
              </button>
            )}
          </div>
        )}

        {exhausted && !result?.solved && (
          <div className="mt-3 space-y-2">
            <p className="text-xs text-amber-500 glass rounded-xl p-3">No attempts left. The model approach is shown below. Practise again to reset your attempts; XP is still paid once, when you solve it.</p>
            <button onClick={onReset} className="w-full px-3 py-2.5 rounded-lg glass text-cyan-400 text-xs font-bold flex items-center justify-center gap-1.5">
              <RotateCcw className="w-3.5 h-3.5" /> Practise again
            </button>
          </div>
        )}
      </div>

      {/* Hidden until solved or exhausted */}
      {!revealed && (
        <div className="glass rounded-2xl p-4 text-xs text-muted-foreground flex items-start gap-2">
          <Lock className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span>The model approach, the missed points and the engineering insight unlock when you solve this challenge or use all {MAX_ATTEMPTS} attempts.</span>
        </div>
      )}

      {revealed && (
        <div className="space-y-4 animate-fade-in">
          {result && result.covered.length > 0 && (
            <div>
              <h4 className="text-[10px] uppercase tracking-wider text-green-400 mb-1.5 flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> Key points you covered</h4>
              <ul className="space-y-1">
                {result.covered.map((m, i) => <li key={i} className="text-xs text-foreground/85 glass rounded-lg p-2 flex gap-2"><span className="text-green-400">✓</span>{m.point}</li>)}
              </ul>
            </div>
          )}
          {notCovered.length > 0 && (
            <div>
              <h4 className="text-[10px] uppercase tracking-wider text-red-400 mb-1.5 flex items-center gap-1"><XCircle className="w-3 h-3" /> Key points you missed</h4>
              <ul className="space-y-1">
                {notCovered.map((m, i) => <li key={i} className="text-xs text-foreground/85 glass rounded-lg p-2 flex gap-2"><span className="text-red-400">✗</span>{m.point}</li>)}
              </ul>
            </div>
          )}
          <div>
            <h4 className="text-[10px] uppercase tracking-wider text-purple-400 mb-1.5 flex items-center gap-1"><Lightbulb className="w-3 h-3" /> Engineering insight</h4>
            <p className="text-xs text-foreground/90 glass rounded-lg p-3 leading-relaxed border-l-2 border-purple-400/40">{challenge.insight}</p>
          </div>
          <div>
            <h4 className="text-[10px] uppercase tracking-wider text-cyan-400 mb-1.5 flex items-center gap-1"><ListChecks className="w-3 h-3" /> Model approach</h4>
            <ul className="space-y-1">
              {challenge.approach.map((a, i) => <li key={i} className="text-xs text-foreground/85 glass rounded-lg p-2 flex gap-2"><span className="text-cyan-400 font-bold">{i + 1}.</span>{a}</li>)}
            </ul>
          </div>
        </div>
      )}

      <button onClick={onBack} className="w-full px-3 py-2.5 rounded-lg glass text-cyan-400 text-xs font-bold flex items-center justify-center gap-1.5">
        Back to Challenges <ArrowRight className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
