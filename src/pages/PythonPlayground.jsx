import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import BackButton from '@/components/BackButton';
import PythonRunner from '@/components/learning/PythonRunner';
import { PYTHON_PRACTICE, PLAYGROUND_STARTER } from '@/lib/curriculum/pythonPractice';
import { PY_TEMPLATES } from '@/lib/python/projectTemplates';
import { getLesson } from '@/lib/curriculum';
import { useApp } from '@/lib/AppContext';
import { Terminal, ChevronRight, Share2, Copy, Check } from 'lucide-react';

export default function PythonPlayground() {
  const navigate = useNavigate();
  const { selectedClass } = useApp();
  const [key, setKey] = useState(0);
  const [starter, setStarter] = useState(PLAYGROUND_STARTER);
  const [starterInput, setStarterInput] = useState('');
  const [forceInitial, setForceInitial] = useState(false);
  const [code, setCode] = useState('');
  const [copied, setCopied] = useState(false);

  // Lessons open within the selected class, so list that class's exercises.
  const exercises = Object.keys(PYTHON_PRACTICE)
    .map(id => ({ id, lesson: getLesson(selectedClass, id) }))
    .filter(x => x.lesson);

  const loadTemplate = (t) => {
    setStarter(t.code);
    setStarterInput(t.sample || '');
    setForceInitial(true);
    setKey(k => k + 1);
  };

  const shareCode = async () => {
    const text = code || starter;
    try {
      if (navigator.share) { await navigator.share({ title: 'My RoboCraft Python code', text }); return; }
      throw new Error('no share sheet');
    } catch (e) {
      if (e?.name === 'AbortError') return;
      try {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch { /* clipboard unavailable */ }
    }
  };

  return (
    <div className="max-w-3xl lg:max-w-5xl mx-auto px-4 py-4 pb-28 space-y-4">
      <BackButton />
      <div className="flex items-center gap-3 animate-slide-up">
        <div className="w-11 h-11 rounded-2xl bg-green-500/15 flex items-center justify-center"><Terminal className="w-5 h-5 text-green-400" /></div>
        <div>
          <h1 className="text-xl font-bold">Python Playground</h1>
          <p className="text-xs text-muted-foreground">Write and run real Python — right in the app. Needs internet the first time. Your code saves on this device automatically, even as a guest.</p>
        </div>
      </div>

      <PythonRunner key={key} title="Your code" initialCode={starter} initialInput={starterInput}
        storageKey="py_playground" forceInitial={forceInitial} onCodeChange={setCode} />
      <div className="flex items-center gap-4">
        <button onClick={() => { try { localStorage.removeItem('py_playground'); } catch { /* ignore */ } setStarter(PLAYGROUND_STARTER); setStarterInput(''); setForceInitial(true); setKey(k => k + 1); }}
          className="text-[11px] text-muted-foreground hover:text-cyan-400">Start fresh</button>
        <button onClick={shareCode} className="text-[11px] text-muted-foreground hover:text-cyan-400 flex items-center gap-1">
          {copied ? <><Check className="w-3.5 h-3.5 text-green-400" /> Code copied</> : <><Share2 className="w-3.5 h-3.5" /> Share / copy code</>}
        </button>
        <span className="text-[11px] text-muted-foreground flex items-center gap-1"><Copy className="w-3 h-3" /> Saved on this device</span>
      </div>

      <div>
        <h2 className="text-sm font-bold mb-2">Start from a template</h2>
        <p className="text-[11px] text-muted-foreground mb-2">Loading a template replaces the code in the editor above.</p>
        <div className="grid grid-cols-2 gap-2">
          {PY_TEMPLATES.map(t => (
            <button key={t.id} onClick={() => loadTemplate(t)} className="glass rounded-xl p-3 text-left hover:bg-green-500/5">
              <span className="block text-xs font-semibold">{t.title}</span>
              <span className="block text-[10px] text-muted-foreground mt-0.5">{t.summary}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <h2 className="text-sm font-bold mb-2">Practice by lesson</h2>
        {exercises.length === 0 && <p className="text-xs text-muted-foreground">Python lessons are in Class 8, Class 9 and Class 10. Use the playground above to practise anything.</p>}
        <div className="space-y-2">
          {exercises.map(({ id, lesson }) => (
            <button key={id} onClick={() => navigate(`/lesson/${id}`)} className="w-full glass rounded-xl p-3 flex items-center gap-3 text-left hover:bg-cyan-500/5">
              <span className="text-[10px] font-bold text-green-400 shrink-0">Try it</span>
              <span className="flex-1 text-xs font-medium">{lesson.title}</span>
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
