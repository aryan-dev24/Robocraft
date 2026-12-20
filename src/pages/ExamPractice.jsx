import React, { useEffect, useMemo, useReducer, useState } from 'react';
import { useApp } from '@/lib/AppContext';
import { getSubjects } from '@/lib/curriculum';
import { getTextbook } from '@/lib/curriculum/textbook';
import { buildPaper, PATTERNS, UNITS } from '@/lib/exam/paper';
import { attemptReducer, initialAttempt, attemptView, attemptScore, blocksInUse, canStartLong, historyEntry, xpForSave, PHASES } from '@/lib/exam/attempt';
import { downloadPaperPdf } from '@/lib/exam/paperPdf';
import ExamCorner from '@/components/lesson/ExamCorner';
import RichText from '@/components/lesson/RichText';
import ShareScoreButton from '@/components/share/ShareScoreButton';
import BackButton from '@/components/BackButton';
import { formatClass } from '@/lib/utils';
import { toast } from '@/components/ui/use-toast';
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogAction, AlertDialogCancel } from '@/components/ui/alert-dialog';
import { GraduationCap, FileText, Timer, Play, Pause, Download, Eye, EyeOff, Check, X, Trophy, BookOpen, ChevronDown, ChevronUp, RotateCcw, Loader2, ExternalLink } from 'lucide-react';

const fmt = s => `${Math.floor(s / 3600) ? Math.floor(s / 3600) + ':' : ''}${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

function SelfMark({ max, value, disabled, onPick }) {
  return (
    <div className="flex items-center gap-1 flex-wrap mt-2">
      <span className="text-[10px] text-muted-foreground mr-1">{disabled ? 'Self-mark (saved):' : 'Your self-mark:'}</span>
      {Array.from({ length: max + 1 }, (_, m) => (
        <button key={m} disabled={disabled} onClick={() => onPick(m)}
          className={`w-7 h-7 rounded-lg text-xs font-bold disabled:opacity-60 ${value === m ? 'bg-green-500 text-white' : 'glass hover:bg-green-500/10'}`}>{m}</button>
      ))}
    </div>
  );
}

/** A written answer. During the timed paper it is a plain box with no checks. After Finish it is read-only and shows the model answer. */
function WrittenAnswer({ label, q, marks, text, locked, limited, lessonTitle, review, canSelfMark, selfValue, onType, onSelfMark }) {
  const [show, setShow] = useState(false);
  return (
    <div className="glass rounded-xl p-3">
      <div className="flex gap-2 items-start">
        <span className="text-xs font-bold text-cyan-500 mt-0.5 whitespace-nowrap">{label}</span>
        <p className="text-sm flex-1">{q.q}</p>
        <span className="text-[10px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground">[{marks}]</span>
      </div>
      {lessonTitle && <p className="text-[10px] text-muted-foreground mt-1 ml-6">Chapter: {lessonTitle}</p>}
      <textarea value={text || ''} disabled={locked} readOnly={locked} onChange={e => onType(e.target.value)} rows={marks > 2 ? 5 : 3}
        aria-label={`Answer ${label}`} placeholder={limited ? 'Section B limit reached — see the note above' : (locked ? '' : 'Write your answer here…')}
        className="mt-2 w-full glass rounded-xl px-3 py-2 text-xs disabled:opacity-70" />
      {review && (
        <>
          <button onClick={() => setShow(!show)} className="mt-2 text-xs font-semibold text-cyan-500 flex items-center gap-1">
            {show ? <><EyeOff className="w-3.5 h-3.5" /> Hide model answer</> : <><Eye className="w-3.5 h-3.5" /> Show model answer</>}
          </button>
          {show && (
            <div className="mt-2 border-l-2 border-green-500 pl-3">
              <RichText text={q.a} className="text-[13px]" />
              <SelfMark max={marks} value={selfValue} disabled={!canSelfMark} onPick={onSelfMark} />
            </div>
          )}
        </>
      )}
    </div>
  );
}

/**
 * One timed paper attempt. The reducer in lib/exam/attempt.js decides what can change:
 * running (answers, no marks, no score) -> review after Finish (answers locked, model
 * answers and self-marks) -> saved (marks locked, the score is saved).
 */
function PaperView({ paper, onSave }) {
  const p = paper.pattern;
  const [st, dispatch] = useReducer(attemptReducer, paper, initialAttempt);
  const v = attemptView(st);
  const score = attemptScore(paper, st);
  const [dialog, setDialog] = useState(null);   // 'finish' | 'save' | null
  const [busy, setBusy] = useState('');
  const [xp, setXp] = useState(null);
  const started = blocksInUse(st.long).size;

  // The clock runs only while the paper is running and not paused.
  useEffect(() => {
    if (!v.answersOpen) return undefined;
    const id = setInterval(() => dispatch({ type: 'tick' }), 1000);
    return () => clearInterval(id);
  }, [v.answersOpen]);

  useEffect(() => {
    if (st.endedBy === 'time') toast({ title: "Time's up", description: 'Your answers are locked. Check your written answers against the model answers, then save your score.' });
  }, [st.endedBy]);

  const pdf = async (withAnswers) => {
    setBusy(withAnswers ? 'key' : 'paper');
    try { await downloadPaperPdf(paper, withAnswers); }
    catch (e) { console.error(e); toast({ title: "Couldn't make the PDF", description: 'Please try again.' }); }
    finally { setBusy(''); }
  };

  const confirm = () => {
    if (dialog === 'finish') dispatch({ type: 'finish' });
    if (dialog === 'save') { setXp(onSave(score)); dispatch({ type: 'save' }); }
    setDialog(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const statusLabel = v.running ? (v.paused ? 'Paused' : 'Timed paper') : (st.phase === PHASES.SAVED ? 'Saved' : 'Review');

  return (
    <div className="space-y-4">
      <div className="sticky top-14 z-30 glass-strong rounded-2xl px-3 py-2 flex items-center gap-2">
        <Timer className={`w-4 h-4 ${st.secs < 600 && v.running ? 'text-red-500' : 'text-cyan-500'}`} />
        <span className={`font-mono text-sm font-bold ${st.secs < 600 && v.running ? 'text-red-500' : ''}`}>{fmt(st.secs)}</span>
        {v.running && (
          <button onClick={() => dispatch({ type: 'togglePause' })} className="p-1.5 rounded-lg glass" aria-label={st.paused ? 'Resume' : 'Pause'}>
            {st.paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          </button>
        )}
        <span className="ml-auto text-xs font-bold text-muted-foreground">{statusLabel}</span>
        {v.canFinish && <button onClick={() => setDialog('finish')} className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-xs font-bold">Finish</button>}
      </div>

      {v.paused && (
        <div className="glass-strong rounded-2xl p-3 text-xs text-amber-500 text-center">
          Paused. The timer has stopped and answering is locked. Tap resume to carry on.
        </div>
      )}

      {v.running && !v.paused && (
        <p className="text-[11px] text-muted-foreground text-center">Answers are not marked during the paper. Model answers, marks and your score appear after you Finish.</p>
      )}

      {st.phase === PHASES.REVIEW && (
        <div className="glass-strong rounded-2xl p-4 text-center space-y-2">
          <Trophy className="w-8 h-8 text-yellow-400 mx-auto" />
          <p className="text-sm font-bold">{st.endedBy === 'time' ? "Time's up" : 'Paper finished'} · answers locked</p>
          <p className="text-xs text-muted-foreground">Check each written answer against its model answer and tap your self-mark. Then save your score. Until you save, this attempt is not in Past papers.</p>
          <p className="text-xl font-bold">{score.total} / {score.max}</p>
          <button onClick={() => setDialog('save')} className="w-full py-2.5 rounded-xl bg-gradient-to-r from-green-500 to-emerald-600 text-white text-sm font-bold">Save my score</button>
        </div>
      )}

      {st.phase === PHASES.SAVED && (
        <div className="glass-strong rounded-2xl p-5 text-center">
          <Trophy className="w-10 h-10 text-yellow-400 mx-auto mb-2" />
          <p className="text-2xl font-bold">{score.total} / {score.max}</p>
          <p className="text-sm text-muted-foreground">{Math.round((score.total / score.max) * 100)}% · Section A {score.mcq + score.short}/{score.aMax} · Section B {score.bestB}/{score.bMax}</p>
          <p className="text-xs text-muted-foreground mt-2">Saved to Past papers. {xp > 0 ? `+${xp} XP for your first save of this paper.` : 'No XP: this paper number was saved before.'} Section B counts your best {p.B.attempt} questions.</p>
          <ShareScoreButton className="mt-3 w-full" card={() => ({
            title: p.title, subtitle: `RoboCraft practice paper · ${p.board}`,
            value: `${score.total}/${score.max}`, outOf: `${Math.round((score.total / score.max) * 100)}%`,
            percent: Math.round((score.total / score.max) * 100),
            stats: [['Section A', `${score.mcq + score.short}/${score.aMax}`], ['Section B', `${score.bestB}/${score.bMax}`], ['Time', fmt(p.minutes * 60 - st.secs)]],
          })} />
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        <button onClick={() => pdf(false)} disabled={!!busy} className="glass rounded-xl py-2.5 text-xs font-bold text-cyan-500 flex items-center justify-center gap-1.5">
          {busy === 'paper' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />} Paper PDF
        </button>
        <button onClick={() => pdf(true)} disabled={!!busy || !v.showAnswers} className="glass rounded-xl py-2.5 text-xs font-bold text-green-500 flex items-center justify-center gap-1.5 disabled:opacity-50">
          {busy === 'key' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />} {v.showAnswers ? 'Answer key PDF' : 'Answer key (after Finish)'}
        </button>
      </div>

      <div className="glass-strong rounded-2xl p-4">
        <h3 className="text-sm font-bold">Section A <span className="text-muted-foreground font-normal">({score.aMax} marks · attempt all)</span></h3>
        <p className="text-xs font-bold text-muted-foreground mt-3 mb-2">Question 1 — choose the correct option [1 mark each]</p>
        <div className="space-y-2">
          {paper.sectionA.mcqs.map((q, i) => {
            const picked = st.mcq[i];
            const reveal = v.showAnswers;
            return (
              <div key={i} className="glass rounded-xl p-3">
                <p className="text-sm mb-2"><span className="font-bold text-cyan-500">({i + 1})</span> {q.q}</p>
                <div className="grid gap-1.5">
                  {q.options.map((o, k) => {
                    const right = k === q.answer, mine = picked === k;
                    const tone = reveal
                      ? (right ? 'bg-green-500/15 text-green-600 dark:text-green-400' : mine ? 'bg-red-500/15 text-red-500' : 'opacity-50')
                      : (mine ? 'bg-cyan-500/20 ring-1 ring-cyan-500' : 'glass hover:bg-cyan-500/10');
                    return (
                      <button key={k} disabled={!v.answersOpen} onClick={() => dispatch({ type: 'pick', i, k })}
                        className={`text-left text-xs px-3 py-2 rounded-lg flex items-center gap-2 disabled:cursor-not-allowed ${tone}`}>
                        {reveal && right && <Check className="w-3.5 h-3.5" />}{reveal && mine && !right && <X className="w-3.5 h-3.5" />}
                        <span>({'abcd'[k]}) {o}</span>
                      </button>
                    );
                  })}
                </div>
                {reveal && q.explanation && <p className="text-[11px] text-muted-foreground mt-2">{q.explanation}</p>}
              </div>
            );
          })}
        </div>
        <p className="text-xs font-bold text-muted-foreground mt-4 mb-2">Question 2 — answer briefly [{p.A.shortMarks} marks each]</p>
        <div className="space-y-2">
          {paper.sectionA.shorts.map((q, i) => (
            <WrittenAnswer key={i} label={`(${i + 1})`} q={q} marks={p.A.shortMarks} text={st.short[i]} locked={!v.answersOpen}
              review={v.showAnswers} canSelfMark={v.canSelfMark} selfValue={st.selfShort[i]} lessonTitle={paper.lessonTitle(q.lessonId)}
              onType={text => dispatch({ type: 'typeShort', i, text })} onSelfMark={m => dispatch({ type: 'selfShort', i, m })} />
          ))}
        </div>
      </div>

      <div className="glass-strong rounded-2xl p-4">
        <h3 className="text-sm font-bold">Section B <span className="text-muted-foreground font-normal">({score.bMax} marks · attempt any {p.B.attempt})</span></h3>
        {v.running && (
          <p className="text-[11px] mt-1 text-muted-foreground">Questions started: <b>{started} of {p.B.attempt}</b>. You can start at most {p.B.attempt}; the rest stay locked.</p>
        )}
        <div className="space-y-4 mt-3">
          {paper.sectionB.map((b, bi) => (
            <div key={bi}>
              <p className="text-xs font-bold mb-2">Question {bi + 3} <span className="text-muted-foreground font-normal">· {b.unit}</span></p>
              <div className="space-y-2">
                {b.parts.map((q, pi) => {
                  const key = `${bi}-${pi}`;
                  const limited = !canStartLong(st, key);
                  return (
                    <WrittenAnswer key={pi} label={`(${'abc'[pi]})`} q={q} marks={p.B.partMarks} text={st.long[key]}
                      locked={!v.answersOpen || limited} limited={v.running && limited} review={v.showAnswers} canSelfMark={v.canSelfMark}
                      selfValue={st.selfLong[key]} lessonTitle={paper.lessonTitle(q.lessonId)}
                      onType={text => dispatch({ type: 'typeLong', key, text })} onSelfMark={m => dispatch({ type: 'selfLong', key, m })} />
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {v.canFinish && (
        <button onClick={() => setDialog('finish')} className="w-full py-3 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-bold">Finish paper</button>
      )}

      <AlertDialog open={dialog !== null} onOpenChange={o => { if (!o) setDialog(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{dialog === 'finish' ? 'Finish the paper?' : 'Save this score?'}</AlertDialogTitle>
            <AlertDialogDescription>
              {dialog === 'finish'
                ? 'Your answers will be locked and cannot be changed. The timer stops, and the model answers open so you can check your written answers.'
                : 'Your self-marks become final and this score is saved to Past papers. It cannot be changed after this.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep working</AlertDialogCancel>
            <AlertDialogAction onClick={confirm}>{dialog === 'finish' ? 'Finish paper' : 'Save score'}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function QuestionBank({ classId }) {
  const subjects = getSubjects(classId);
  const [sub, setSub] = useState(subjects[0]?.id);
  const [open, setOpen] = useState(null);
  const lessons = subjects.find(s => s.id === sub)?.lessons || [];
  return (
    <div className="space-y-3">
      <div className="flex gap-2 overflow-x-auto pb-1">
        {subjects.map(s => (
          <button key={s.id} onClick={() => { setSub(s.id); setOpen(null); }}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap ${sub === s.id ? 'bg-cyan-500 text-white' : 'glass'}`}>{s.name}</button>
        ))}
      </div>
      {lessons.map(l => {
        const book = getTextbook(l.id);
        const n = (book?.exam?.short?.length || 0) + (book?.exam?.long?.length || 0);
        if (!n) return null;
        const isOpen = open === l.id;
        return (
          <div key={l.id} className="glass-strong rounded-2xl">
            <button onClick={() => setOpen(isOpen ? null : l.id)} className="w-full flex items-center gap-2 p-4 text-left">
              <BookOpen className="w-4 h-4 text-cyan-500" />
              <span className="text-sm font-semibold flex-1">{l.title}</span>
              <span className="text-[10px] text-muted-foreground">{n} Qs</span>
              {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            {isOpen && <div className="px-2 pb-2"><ExamCorner exam={book.exam} /></div>}
          </div>
        );
      })}
    </div>
  );
}

function ExamPracticeInner() {
  const { selectedClass, getProgressForClass, updateProgress, grant } = useApp();
  const progress = getProgressForClass(selectedClass);
  const pattern = PATTERNS[selectedClass];
  const history = progress.examHistory || [];
  const [tab, setTab] = useState('paper');
  const [paperNo, setPaperNo] = useState(null);
  const paper = useMemo(() => (paperNo ? buildPaper(selectedClass, paperNo) : null), [selectedClass, paperNo]);
  const nextNo = (history.reduce((m, h) => Math.max(m, h.paperNo || 0), 0) || 0) + 1;

  // Saving writes the score that was shown. XP is given once per paper number.
  const onSave = (score) => {
    const xp = xpForSave(history, paperNo, score);
    updateProgress(selectedClass, { examHistory: [historyEntry(paperNo, score), ...history].slice(0, 30) });
    if (xp > 0) grant(selectedClass, { xp, label: 'Exam paper saved' });
    toast({ title: `Paper #${paperNo} saved: ${score.total}/${score.max}`, description: xp > 0 ? `+${xp} XP for your first save of this paper.` : 'No XP: you have saved this paper before.' });
    return xp;
  };

  if (!pattern) return null;

  return (
    <div className="max-w-2xl mx-auto px-4 py-4 pb-8">
      <div className="flex items-center gap-2 mb-4">
        <BackButton />
        <h1 className="text-lg font-bold flex items-center gap-2"><GraduationCap className="w-5 h-5 text-amber-500" /> Exam Practice</h1>
      </div>

      {!paper && (
        <>
          <div className="glass-strong rounded-2xl p-5 mb-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-500">{pattern.board} · {formatClass(selectedClass)}</p>
            <h2 className="text-base font-bold mt-1">{pattern.title}</h2>
            <p className="text-xs text-muted-foreground mt-1">{pattern.total} marks · {pattern.minutes / 60} hours · Section A compulsory, Section B attempt any {pattern.B.attempt}</p>
            <div className="mt-3 grid gap-1">
              {UNITS[selectedClass].map(u => (
                <div key={u.name} className="flex text-[11px] text-muted-foreground"><span className="flex-1">{u.name}</span><span className="font-semibold">{u.marks} marks</span></div>
              ))}
            </div>
            <p className="text-[10px] text-muted-foreground mt-3">Unit mark weights are RoboCraft's estimate, not an official CISCE breakdown. The section layout is a RoboCraft practice format. Check the official CISCE specimen paper below for the exact pattern.</p>
            <p className="text-[10px] font-semibold text-amber-500 mt-2">RoboCraft is not affiliated with or endorsed by CISCE.</p>
          </div>

          <OfficialPapers classId={selectedClass} />

          <div className="grid grid-cols-2 gap-2 mb-4">
            {[['paper', 'Timed papers', FileText], ['bank', 'Practice (open-book)', BookOpen]].map(([id, label, Icon]) => (
              <button key={id} onClick={() => setTab(id)}
                className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 ${tab === id ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white' : 'glass'}`}>
                <Icon className="w-4 h-4" /> {label}
              </button>
            ))}
          </div>

          {tab === 'paper' ? (
            <div className="space-y-3">
              <button onClick={() => setPaperNo(nextNo)} className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-bold flex items-center justify-center gap-2">
                <Play className="w-4 h-4" /> Start Paper #{nextNo} (timed)
              </button>
              {history.length > 0 && (
                <div className="glass-strong rounded-2xl p-4">
                  <h3 className="text-xs font-bold mb-2">Your past papers</h3>
                  <div className="space-y-1.5">
                    {history.map((h, i) => (
                      <div key={i} className="flex items-center gap-2 text-xs">
                        <span className="font-semibold w-16">Paper #{h.paperNo}</span>
                        <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden"><div className="h-full bg-green-500" style={{ width: `${(h.total / h.max) * 100}%` }} /></div>
                        <span className="w-14 text-right">{h.total}/{h.max}</span>
                        <button onClick={() => setPaperNo(h.paperNo)} className="p-1 rounded glass" aria-label="Retry"><RotateCcw className="w-3 h-3" /></button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <p className="text-[11px] text-muted-foreground text-center">Every paper is different and covers every unit. Download it as a PDF to write on paper.</p>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-[11px] text-muted-foreground text-center">Practice mode is open-book and untimed. Model answers and checks are here on purpose. Practice never changes your paper score.</p>
              <QuestionBank classId={selectedClass} />
            </div>
          )}
        </>
      )}

      {paper && (
        <>
          <button onClick={() => setPaperNo(null)} className="text-xs text-cyan-500 mb-3">← All papers</button>
          <PaperView key={paperNo} paper={paper} onSave={onSave} />
        </>
      )}
    </div>
  );
}

/**
 * Official CISCE specimen papers, by class. A link is listed only after its PDF
 * loaded from cisce.org. A class without a checked link shows a TODO instead.
 */
const OFFICIAL_SPECIMEN = {
  class_9: {
    url: null,
    todo: 'TODO(owner): add the official CISCE Class IX Robotics and Artificial Intelligence specimen link. Not verified yet, so not linked.',
  },
  class_10: {
    url: 'https://cisce.org/wp-content/uploads/2024/06/ICSE_2025_SPECIMEN_661_RAI.pdf',
    label: 'ICSE 2025 specimen paper: Robotics and Artificial Intelligence (PDF)',
    todo: 'TODO(owner): confirm on cisce.org that this is the Class X paper. The PDF itself does not print its class.',
  },
  class_11: {
    url: null,
    todo: 'TODO(owner): add the official ISC Robotics specimen link for Class XI. Not verified yet, so not linked.',
  },
};

/** Official CISCE specimen papers for the class. Opens outside RoboCraft, so it is said first. */
function OfficialPapers({ classId }) {
  const [open, setOpen] = useState(false);
  const official = OFFICIAL_SPECIMEN[classId];
  return (
    <div className="glass-strong rounded-2xl p-4 mb-4 border-l-2 border-amber-500">
      <button onClick={() => setOpen(o => !o)} className="w-full flex items-center gap-2 text-left">
        <ExternalLink className="w-4 h-4 text-amber-500 shrink-0" />
        <span className="flex-1">
          <span className="block text-sm font-bold">Official CISCE specimen papers</span>
          <span className="block text-[11px] text-muted-foreground">Sample papers from the CISCE website. Opens outside RoboCraft.</span>
        </span>
        {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
      </button>
      {open && (
        <div className="mt-3 space-y-2 text-[11px] text-muted-foreground">
          <p>A specimen paper is a sample paper that CISCE publishes for a subject. Practise the official one alongside RoboCraft's papers.</p>
          {official?.url && (
            <a href={official.url} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg glass font-bold text-cyan-500">
              <ExternalLink className="w-3.5 h-3.5" /> {official.label} <span className="font-normal text-muted-foreground">(opens cisce.org)</span>
            </a>
          )}
          {official?.todo && <p className="text-amber-500">{official.todo}</p>}
          <p className="text-amber-500">The link leaves RoboCraft and opens the CISCE website in a new tab.</p>
          <p>Write the specimen paper on real paper with a timer. Mark it against the model answers in your lesson, then use RoboCraft's papers for extra practice.</p>
        </div>
      )}
    </div>
  );
}

// RoboCraft practice papers exist for Classes 9 to 11 only.
export default function ExamPractice() {
  const { selectedClass } = useApp();
  if (!PATTERNS[selectedClass]) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6">
        <div className="glass-strong rounded-2xl p-6 max-w-md text-center">
          <h2 className="text-lg font-semibold mb-2">Exam papers are for Classes 9 to 11</h2>
          <p className="text-sm text-muted-foreground">For Classes 6 to 8, use Learn to practise lessons, quizzes and projects.</p>
        </div>
      </div>
    );
  }
  return <ExamPracticeInner />;
}
