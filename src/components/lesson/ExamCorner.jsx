import React, { useEffect, useRef, useState } from 'react';
import { GraduationCap, Eye, EyeOff, Check } from 'lucide-react';
import RichText from '@/components/lesson/RichText';
import AnswerChecker from '@/components/exam/AnswerChecker';

/** One written question. The model answer appears only after the student has run a check. */
function ExamQuestion({ q, n, marks, onAi, onSelf }) {
  const [attempted, setAttempted] = useState(false);
  const [show, setShow] = useState(false);
  const [got, setGot] = useState(null);       // self-mark, kept apart from the AI mark
  return (
    <div className="glass rounded-xl p-3">
      <div className="flex gap-2 items-start">
        <span className="text-xs font-bold text-cyan-500 mt-0.5">Q{n}.</span>
        <p className="text-sm font-medium flex-1">{q.q}</p>
        <span className="text-[10px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground whitespace-nowrap">[{marks}]</span>
      </div>
      <AnswerChecker question={q.q} model={q.a} marks={marks} onAiMark={onAi} onAttempt={() => setAttempted(true)} />
      {attempted ? (
        <button onClick={() => setShow(!show)} className="mt-2 text-xs font-semibold text-cyan-500 flex items-center gap-1">
          {show ? <><EyeOff className="w-3.5 h-3.5" /> Hide model answer</> : <><Eye className="w-3.5 h-3.5" /> Show model answer</>}
        </button>
      ) : (
        <p className="mt-2 text-[10px] text-muted-foreground">Check your answer first. The model answer shows after your first check.</p>
      )}
      {show && attempted && (
        <div className="mt-2 border-l-2 border-green-500 pl-3 animate-fade-in">
          <RichText text={q.a} className="text-[13px]" />
          <div className="mt-3 flex items-center gap-1.5 flex-wrap">
            <span className="text-[10px] text-muted-foreground mr-1">Self-mark:</span>
            {Array.from({ length: marks + 1 }, (_, m) => (
              <button key={m} onClick={() => { setGot(m); onSelf(m); }}
                className={`w-7 h-7 rounded-lg text-xs font-bold transition-all ${got === m ? 'bg-green-500 text-white' : 'glass hover:bg-green-500/10'}`}>{m}</button>
            ))}
            {got !== null && <span className="text-[10px] text-green-500 flex items-center gap-1 ml-1"><Check className="w-3 h-3" /> {got}/{marks}</span>}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Exam-style written questions (short + long) with model answers.
 * AI marks and self-marks are kept separately and shown separately; neither overrides the other.
 * onPracticed() is called once, when every question has an AI mark or a self-mark.
 */
export default function ExamCorner({ exam, onPracticed, practiceFallback }) {
  const [ai, setAi] = useState({});     // key -> AI mark (null once the answer is changed)
  const [self, setSelf] = useState({}); // key -> self-mark
  const practicedRef = useRef(false);
  const short = exam?.short || [], long = exam?.long || [];
  const questions = [
    ...short.map((q, i) => ({ key: 's' + i, q, marks: 2, n: i + 1 })),
    ...long.map((q, i) => ({ key: 'l' + i, q, marks: 5, n: short.length + i + 1 })),
  ];
  const complete = questions.length > 0 && questions.every(x => ai[x.key] != null || self[x.key] != null);
  useEffect(() => {
    if (complete && !practicedRef.current) { practicedRef.current = true; onPracticed?.(); }
  }, [complete, onPracticed]);
  if (!exam || questions.length === 0) {
    // No exam-style questions for this chapter (e.g. Classes 6–8): say so
    // honestly and point at the practice that does exist, instead of
    // silently showing nothing or inventing board questions.
    if (!practiceFallback) return null;
    return (
      <div className="glass-strong rounded-2xl p-5 animate-slide-up">
        <div className="flex items-center gap-2 mb-1">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-amber-500/15">
            <GraduationCap className="w-4 h-4 text-amber-500" />
          </div>
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-amber-500">Practice Corner</h3>
            <p className="text-[10px] text-muted-foreground">No exam-style written questions for this chapter yet</p>
          </div>
        </div>
        <p className="text-xs text-foreground/80 mt-2">Practise this chapter with its quiz and flashcards instead — they use questions from this lesson.</p>
        {practiceFallback.quizCount > 0 && (
          <button onClick={practiceFallback.onQuiz} className="mt-3 w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-xs font-bold">
            Take the chapter quiz ({practiceFallback.quizCount} questions)
          </button>
        )}
      </div>
    );
  }

  const tally = (marks) => {
    const done = questions.filter(x => marks[x.key] != null);
    return { got: done.reduce((a, x) => a + marks[x.key], 0), max: done.reduce((a, x) => a + x.marks, 0), count: done.length };
  };
  const aiTally = tally(ai), selfTally = tally(self);

  return (
    <div className="glass-strong rounded-2xl p-5 animate-slide-up">
      <div className="flex items-center gap-2 mb-1">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-amber-500/15">
          <GraduationCap className="w-4 h-4 text-amber-500" />
        </div>
        <div className="flex-1">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-amber-500">Exam Corner</h3>
          <p className="text-[10px] text-muted-foreground">Exam-style written questions with model answers</p>
        </div>
        <div className="text-right text-[11px] space-y-0.5">
          {aiTally.count > 0 && <p className="font-bold text-violet-400">AI examiner {aiTally.got}/{aiTally.max}</p>}
          {selfTally.count > 0 && <p className="font-bold text-green-500">Self-mark {selfTally.got}/{selfTally.max}</p>}
        </div>
      </div>
      {short.length > 0 && <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mt-4 mb-2">Short answer · 2 marks each</p>}
      <div className="space-y-2">
        {questions.filter(x => x.marks === 2).map(x => (
          <ExamQuestion key={x.key} q={x.q} n={x.n} marks={2}
            onAi={m => setAi(p => ({ ...p, [x.key]: m }))} onSelf={m => setSelf(p => ({ ...p, [x.key]: m }))} />
        ))}
      </div>
      {long.length > 0 && <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mt-4 mb-2">Long answer · 5 marks each</p>}
      <div className="space-y-2">
        {questions.filter(x => x.marks === 5).map(x => (
          <ExamQuestion key={x.key} q={x.q} n={x.n} marks={5}
            onAi={m => setAi(p => ({ ...p, [x.key]: m }))} onSelf={m => setSelf(p => ({ ...p, [x.key]: m }))} />
        ))}
      </div>
      <p className="text-[10px] text-muted-foreground mt-3">Tip: in the exam, write key words, a labelled diagram where it helps, and one real example.</p>
    </div>
  );
}
