import ReportButton from '@/components/ReportButton';
import React, { useState, useRef, useEffect } from 'react';
import { formatClass } from '@/lib/utils';
import { useNavigate } from 'react-router-dom';
import { useApp } from '@/lib/AppContext';
import { getReminderSettings, setReminderSettings, remindersAreNative, askWebNotifications } from '@/lib/reminders';
import { lessonsForClass, topicsForClass } from '@/lib/counts';
import { localDay } from '@/lib/gamification';
import { toast } from '@/components/ui/use-toast';
import { Bell, ShoppingBag, ArrowLeft, Check, Cpu, LogOut, Download, Upload, Settings as SettingsIcon, GraduationCap, Trash2, AlertTriangle, X, Moon, Sun } from 'lucide-react';
import { useTheme } from '@/lib/ThemeContext';
import { getUiMode, setUiMode } from '@/lib/uiMode';
import { Gamepad2, Briefcase } from 'lucide-react';


// ── Export / import progress ────────────────────────────────────────────────
// Only RoboCraft's own progress/class keys travel in the file. Import is
// validated key by key and never writes anything until the student confirms
// the overwrite, so a wrong or tampered file cannot clobber real progress.
const EXPORTABLE_KEY = /^robocraft_(progress|class)_[A-Za-z0-9_-]+$/;
const KNOWN_CLASSES = ['class_6', 'class_7', 'class_8', 'class_9', 'class_10', 'class_11', 'python'];

function collectExport() {
  const data = {};
  for (const key of Object.keys(localStorage)) {
    if (!EXPORTABLE_KEY.test(key)) continue;
    const raw = localStorage.getItem(key);
    if (key.startsWith('robocraft_progress_')) {
      try { data[key] = JSON.parse(raw); } catch { /* skip corrupt entry */ }
    } else data[key] = raw;
  }
  return { app: 'RoboCraft', kind: 'progress-export', version: 1, exportedAt: new Date().toISOString(), data };
}

// Returns { ok, error?, entries?, summary? } — entries are [key, stringValue].
function validateImport(parsed) {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return { ok: false, error: 'That file is not a RoboCraft progress export.' };
  if (parsed.app !== 'RoboCraft' || parsed.kind !== 'progress-export') return { ok: false, error: 'That file is not a RoboCraft progress export.' };
  if (parsed.version !== 1) return { ok: false, error: `Unsupported export version (${parsed.version}). Export again from the current app.` };
  const data = parsed.data;
  if (!data || typeof data !== 'object' || Array.isArray(data)) return { ok: false, error: 'The export has no progress data in it.' };
  const entries = [];
  let lessons = 0; const classes = new Set();
  for (const [key, value] of Object.entries(data)) {
    if (!EXPORTABLE_KEY.test(key)) return { ok: false, error: `The file contains an unexpected entry (${key}), so nothing was imported.` };
    if (key.startsWith('robocraft_class_')) {
      if (typeof value !== 'string' || !KNOWN_CLASSES.includes(value)) return { ok: false, error: 'The file has an invalid class choice, so nothing was imported.' };
      entries.push([key, value]);
    } else {
      if (!value || typeof value !== 'object' || Array.isArray(value)) return { ok: false, error: 'The progress data in that file is damaged, so nothing was imported.' };
      for (const [classId, prog] of Object.entries(value)) {
        if (!KNOWN_CLASSES.includes(classId)) return { ok: false, error: `The file contains progress for an unknown class (${classId}), so nothing was imported.` };
        if (!prog || typeof prog !== 'object' || Array.isArray(prog)) return { ok: false, error: 'The progress data in that file is damaged, so nothing was imported.' };
        if (prog.completedLessons !== undefined && !Array.isArray(prog.completedLessons)) return { ok: false, error: 'The progress data in that file is damaged, so nothing was imported.' };
        if (prog.xp !== undefined && typeof prog.xp !== 'number') return { ok: false, error: 'The progress data in that file is damaged, so nothing was imported.' };
        classes.add(classId);
        lessons += (prog.completedLessons || []).length;
      }
      entries.push([key, JSON.stringify(value)]);
    }
  }
  if (!entries.length) return { ok: false, error: 'The export is empty — there is nothing to import.' };
  return { ok: true, entries, summary: `${lessons} completed lesson${lessons === 1 ? '' : 's'} across ${classes.size} class${classes.size === 1 ? '' : 'es'}` };
}

export default function Settings() {
  const navigate = useNavigate();
  const { selectedClass, selectClass, isGuest, user, logout, getProgressForClass } = useApp();
  const [reminder, setReminder] = useState(getReminderSettings);
  const cp = selectedClass ? getProgressForClass(selectedClass) : null;
  const studiedToday = !!cp && cp.lastStreakDate === localDay();
  const updateReminder = async (next) => {
    const merged = { ...reminder, ...next };
    // Web: ask for browser notification permission up front and be honest
    // about the result — never claim phone-style alerts we cannot send.
    if (next.enabled === true && !remindersAreNative) {
      if (typeof Notification === 'undefined') {
        toast({ title: 'Reminders on Home only', description: 'This browser cannot show notifications. You will still see a streak reminder on Home.' });
      } else if (Notification.permission === 'denied') {
        toast({ title: 'Notifications are blocked', description: 'Your browser has blocked RoboCraft notifications, so only the Home streak reminder will show. Allow notifications in your browser site settings to change this.' });
      } else if (Notification.permission === 'default') {
        const granted = await askWebNotifications();
        toast(granted
          ? { title: 'Daily reminder on', description: 'Browser notifications are allowed while RoboCraft is open, plus a streak reminder on Home. Phone notifications need the Android app.' }
          : { title: 'No notification permission', description: 'That is fine — you will still see a streak reminder on Home. Phone notifications need the Android app.' });
      }
    }
    setReminder(merged);
    const res = await setReminderSettings(merged, studiedToday);
    if (!res.ok && res.reason === 'permission') {
      setReminder({ ...merged, enabled: false });
      await setReminderSettings({ enabled: false });
      toast({ title: 'Notifications are blocked', description: 'Allow notifications for RoboCraft in your phone settings, then try again.' });
    } else if (next.enabled === true && remindersAreNative) {
      toast({ title: 'Daily reminder on', description: remindersAreNative ? `We'll remind you at ${merged.time} (skipped on days you've already studied).` : 'You will see a streak reminder on Home. Browser notifications only work while RoboCraft is open; phone notifications need the Android app.' });
    }
  };
  const { theme, setTheme } = useTheme();
  const [changingClass, setChangingClass] = useState(false);
  const [uiMode, setUiModeState] = useState(() => getUiMode(selectedClass));
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [needsPassword, setNeedsPassword] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [pendingImport, setPendingImport] = useState(null); // { entries, summary }
  const importRef = useRef(null);

  // Escape closes dialogs without confirming anything.
  useEffect(() => {
    if (!showDeleteDialog && !pendingImport) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') { setShowDeleteDialog(false); setPendingImport(null); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showDeleteDialog, pendingImport]);

  const exportProgress = () => {
    try {
      const blob = new Blob([JSON.stringify(collectExport(), null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `robocraft-progress-${localDay()}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast({ title: 'Progress exported', description: 'Keep the file safe — import it here to restore your progress on another device.' });
    } catch {
      toast({ title: 'Export failed', description: 'Your browser blocked the download. Try again, or use a different browser.' });
    }
  };

  const onImportFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    let parsed;
    try { parsed = JSON.parse(await file.text()); }
    catch { toast({ title: 'Could not import', description: 'That file is not valid JSON. Choose a RoboCraft progress export (.json).' }); return; }
    const result = validateImport(parsed);
    if (!result.ok) { toast({ title: 'Could not import', description: result.error }); return; }
    setPendingImport(result); // nothing written yet — confirm overwrite first
  };

  const confirmImport = () => {
    try {
      // Remap to whoever is signed in here (or guest), so a file exported
      // under another account/device actually restores for this user.
      const uid = user?.id || 'guest';
      for (const [key, value] of pendingImport.entries) {
        localStorage.setItem(key.replace(/^(robocraft_(?:progress|class))_.+$/, `$1_${uid}`), value);
      }
    } catch {
      setPendingImport(null);
      toast({ title: 'Import failed', description: 'Storage is blocked or full on this device, so nothing was changed.' });
      return;
    }
    setPendingImport(null);
    toast({ title: 'Progress imported', description: 'Reloading so your restored progress shows everywhere.' });
    setTimeout(() => window.location.reload(), 600);
  };

  const classes = [
    { id: 'class_6', name: 'Class 6', desc: 'Robots, circuits, AI basics & block coding', icon: '🧩', color: '#34D399' },
    { id: 'class_7', name: 'Class 7', desc: 'Sensors, actuators & data for AI', icon: '📡', color: '#38BDF8' },
    { id: 'class_8', name: 'Class 8', desc: 'Microcontrollers, motor drivers & Python', icon: '🛠️', color: '#F59E0B' },
    { id: 'class_9', name: 'Class 9', desc: 'Foundation of Robotics, Python, AI & Computing', icon: '🤖', color: '#00D2FF' },
    { id: 'class_10', name: 'Class 10', desc: 'Advanced Robotics, Python Libraries & ML', icon: '⚙️', color: '#818CF8' },
    { id: 'class_11', name: 'Class 11 · ISC', desc: 'Shorter ISC-oriented set: Mechanical Systems, Microcontrollers & Control', icon: '🔧', color: '#C084FC' },
  ];

  const handleClassChange = (classId) => {
    selectClass(classId);
    setChangingClass(false);
    navigate('/');
  };

  const handleDeleteAccount = async () => {
    setIsDeleting(true);
    setDeleteError('');
    try {
      if (user && !isGuest) {
        const { backend } = await import('@/api/client');
        await backend.auth.deleteAccount({ password: deletePassword });
      }
      // Everything this app ever kept on the device, including saved code,
      // podcasts and cached AI answers.
      try {
        Object.keys(localStorage)
          .filter(key => /progress|robocraft|class_|py_code_|podcast_|rc_/i.test(key))
          .forEach(key => localStorage.removeItem(key));
      } catch { /* storage blocked: nothing to clear */ }
      await logout();
      navigate('/login');
    } catch (err) {
      setIsDeleting(false);
      if (err?.needsPassword) {
        setNeedsPassword(true);
        setDeleteError('Enter your password to confirm. Nothing has been deleted yet.');
        return;
      }
      setDeleteError(err?.message || 'Could not delete the account. Please log out, log in again and retry.');
    }
  };

  return (
    <div className="max-w-3xl lg:max-w-5xl mx-auto px-4 py-4 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between animate-slide-up">
        <button onClick={() => navigate('/')} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-cyan-400 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <SettingsIcon className="w-5 h-5 text-cyan-400" />
      </div>

      <h1 className="text-2xl font-bold gradient-text animate-slide-up" style={{ animationDelay: '0.05s' }}>Settings</h1>

      {/* Profile */}
      <div className="glass-strong rounded-2xl p-5 flex items-center gap-4 animate-slide-up" style={{ animationDelay: '0.1s' }}>
        <div className="w-14 h-14 rounded-full glass flex items-center justify-center text-xl font-bold text-cyan-400">
          {user?.full_name?.[0]?.toUpperCase() || 'G'}
        </div>
        <div className="flex-1">
          <h2 className="font-bold text-sm">{user?.full_name || (isGuest ? 'Guest User' : 'User')}</h2>
          <p className="text-xs text-muted-foreground">{user?.email || 'Not signed in'}</p>
          {isGuest && <span className="text-[10px] text-amber-600 dark:text-yellow-400 mt-1 inline-block">Guest mode • Progress saved locally</span>}
        </div>
      </div>

      {/* Appearance / Theme */}
      <div className="glass-strong rounded-2xl p-5 animate-slide-up" style={{ animationDelay: '0.12s' }}>
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-xl glass flex items-center justify-center">
            {theme === 'dark' ? <Moon className="w-5 h-5 text-cyan-400" /> : <Sun className="w-5 h-5 text-cyan-400" />}
          </div>
          <div className="flex-1">
            <h2 className="font-bold text-sm">Appearance</h2>
            <p className="text-xs text-muted-foreground">Choose how RoboCraft looks</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => setTheme('dark')}
            className={`flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold transition-all ${theme === 'dark' ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white neon-glow' : 'glass text-muted-foreground hover:text-cyan-400'}`}
          >
            <Moon className="w-4 h-4" /> Dark
          </button>
          <button
            onClick={() => setTheme('light')}
            className={`flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold transition-all ${theme === 'light' ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white neon-glow' : 'glass text-muted-foreground hover:text-cyan-400'}`}
          >
            <Sun className="w-4 h-4" /> Light
          </button>
        </div>
      </div>

      {/* Daily reminder */}
      <div className="glass-strong rounded-2xl p-5 animate-slide-up" style={{ animationDelay: '0.13s' }}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-orange-500/15 flex items-center justify-center">
            <Bell className="w-5 h-5 text-orange-400" />
          </div>
          <div className="flex-1">
            <h2 className="font-bold text-sm">Daily Study Reminder</h2>
            <p className="text-xs text-muted-foreground">{remindersAreNative ? 'A phone notification to keep your streak' : 'Shows a streak reminder on Home (phone notifications in the Android app)'}</p>
          </div>
          <button role="switch" aria-checked={reminder.enabled} aria-label="Daily study reminder"
            onClick={() => updateReminder({ enabled: !reminder.enabled })}
            className={`w-12 h-7 rounded-full p-1 transition-colors ${reminder.enabled ? 'bg-cyan-500' : 'bg-muted'}`}>
            <span className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${reminder.enabled ? 'translate-x-5' : ''}`} />
          </button>
        </div>
        {reminder.enabled && (
          <label className="mt-3 flex items-center justify-between glass rounded-xl px-3 py-2 text-sm">
            <span className="text-muted-foreground text-xs">Remind me at</span>
            <input aria-label="Daily reminder time" type="time" value={reminder.time} onChange={e => e.target.value && updateReminder({ time: e.target.value })}
              className="bg-transparent font-bold text-cyan-400 outline-none" />
          </label>
        )}
      </div>

      {/* Display style */}
      <div className="glass-strong rounded-2xl p-4 animate-slide-up">
        <h2 className="font-bold text-sm">Display style</h2>
        <p className="text-xs text-muted-foreground mb-3">For {formatClass(selectedClass)}. Pro is calmer and exam-focused; Fun adds games, confetti and rewards.</p>
        <div className="grid grid-cols-2 gap-2">
          {[['fun', 'Fun', 'Games, coins, story map', Gamepad2], ['pro', 'Pro', 'Numericals, tools, tracker', Briefcase]].map(([id, label, sub, Icon]) => (
            <button key={id} onClick={() => { setUiMode(selectedClass, id); setUiModeState(id); toast({ title: `${label} style on`, description: id === 'pro' ? 'Home, lessons and the tracker are now in Pro style.' : 'Games and rewards are back on.' }); }}
              className={`rounded-xl p-3 text-left transition-all ${uiMode === id ? 'bg-cyan-500/15 ring-1 ring-cyan-500' : 'glass'}`}>
              <Icon className={`w-4 h-4 mb-1 ${uiMode === id ? 'text-cyan-500' : 'text-muted-foreground'}`} />
              <p className="text-sm font-bold">{label}</p>
              <p className="text-[10px] text-muted-foreground">{sub}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Reward Shop */}
      <button onClick={() => navigate('/shop')} className="w-full glass-strong rounded-2xl p-4 flex items-center gap-3 hover:bg-cyan-500/5 transition-colors animate-slide-up" style={{ animationDelay: '0.14s' }}>
        <div className="w-10 h-10 rounded-xl bg-yellow-500/15 flex items-center justify-center">
          <ShoppingBag className="w-5 h-5 text-yellow-400" />
        </div>
        <div className="flex-1 text-left">
          <h2 className="font-bold text-sm">Reward Shop</h2>
          <p className="text-xs text-muted-foreground">Avatars, colour themes, frames and mystery boxes</p>
        </div>
        <span className="text-xs text-cyan-400">Open ›</span>
      </button>

      {/* Change Class */}
      <div className="glass-strong rounded-2xl overflow-hidden animate-slide-up" style={{ animationDelay: '0.15s' }}>
        <button
          onClick={() => setChangingClass(!changingClass)}
          className="w-full flex items-center gap-3 p-4 hover:bg-cyan-500/5 transition-colors"
        >
          <div className="w-10 h-10 rounded-xl bg-cyan-500/15 flex items-center justify-center">
            <GraduationCap className="w-5 h-5 text-cyan-400" />
          </div>
          <div className="flex-1 text-left">
            <h2 className="font-bold text-sm">Change Class</h2>
            <p className="text-xs text-muted-foreground">Currently: {formatClass(selectedClass) || 'None'}</p>
          </div>
          <span className="text-xs text-cyan-400">{changingClass ? 'Cancel' : 'Change'}</span>
        </button>

        {changingClass && (
          <div className="border-t border-cyan-500/10 p-3 space-y-2 animate-fade-in">
            <p className="text-xs text-muted-foreground px-2 mb-2">Selecting a new class will load its curriculum. Your progress in each class is saved separately.</p>
            {classes.map(cls => (
              <button
                key={cls.id}
                onClick={() => handleClassChange(cls.id)}
                className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all ${
                  selectedClass === cls.id ? 'glass-strong neon-glow' : 'glass hover:bg-cyan-500/5'
                }`}
              >
                <div className="w-10 h-10 rounded-lg flex items-center justify-center text-xl" style={{ background: `${cls.color}15` }}>
                  {cls.icon}
                </div>
                <div className="flex-1 text-left">
                  <h3 className="text-sm font-medium" style={{ color: cls.color }}>{cls.name}</h3>
                  <p className="text-[10px] text-muted-foreground">{cls.desc} · {lessonsForClass(cls.id)} lessons · {topicsForClass(cls.id)} topics</p>
                </div>
                {selectedClass === cls.id && <Check className="w-4 h-4 text-cyan-400" />}
              </button>
            ))}
            <button onClick={() => navigate('/python-course')} className="w-full flex items-center gap-3 p-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10">
              <div className="w-10 h-10 rounded-lg flex items-center justify-center text-xl bg-emerald-500/15">🐍</div>
              <div className="flex-1 text-left">
                <h3 className="text-sm font-medium text-emerald-600 dark:text-emerald-400">Learn Python</h3>
                <p className="text-[10px] text-muted-foreground">Beginner to advanced course with Hindi videos, for every class</p>
              </div>
              <span className="text-emerald-500">→</span>
            </button>
          </div>
        )}
      </div>

      {/* About */}
      <div className="glass-strong rounded-2xl p-5 animate-slide-up" style={{ animationDelay: '0.2s' }}>
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-xl glass flex items-center justify-center">
            <Cpu className="w-5 h-5 text-cyan-400" />
          </div>
          <div>
            <h2 className="font-bold text-sm">About RoboCraft</h2>
            <p className="text-xs text-muted-foreground">Version {import.meta.env.VITE_APP_VERSION || '1.0.0'}</p>
          </div>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          RoboCraft helps every student learn Robotics, AI &amp; Python: chapters, board-style practice, a circuit lab, a 3-D robot arena, a 3-D design studio and a practical file.
        </p>
        <a href={`${import.meta.env.BASE_URL}about`} onClick={(e) => { e.preventDefault(); navigate('/creator'); }} className="mt-3 flex items-center gap-3 rounded-xl glass p-2.5">
          <img src={`${import.meta.env.BASE_URL}about-photo.jpg`} alt="" className="w-11 h-11 rounded-full object-cover ring-2 ring-cyan-500" />
          <span className="flex-1 min-w-0">
            <span className="block text-sm font-semibold">Made by Aryan</span>
            <span className="block text-[11px] text-muted-foreground">Meet the founder and why RoboCraft exists</span>
          </span>
          <span className="text-cyan-500 text-xs font-semibold">About →</span>
        </a>
        <div className="flex flex-wrap gap-3 mt-3 text-xs">
          {[['privacy.html', 'Privacy policy'], ['terms.html', 'Terms of use'], ['accessibility.html', 'Accessibility'], ['security.html', 'Security'], ['contact.html', 'Contact']].map(([f, label]) => (
            <a key={f} href={`${import.meta.env.BASE_URL}${f}`} target="_blank" rel="noopener" className="text-cyan-500 font-semibold">{label}</a>
          ))}
          <ReportButton label="Report a problem" className="!text-xs" />
        </div>
        <p className="text-[11px] text-muted-foreground mt-3">© {new Date().getFullYear()} Aryan · Made &amp; licensed by Aryan · All rights reserved</p>
      </div>

      {/* Export / import progress */}
      <div className="glass-strong rounded-2xl p-5 animate-slide-up" style={{ animationDelay: '0.21s' }}>
        <h2 className="font-bold text-sm">Your progress file</h2>
        <p className="text-xs text-muted-foreground mt-1 mb-3">Download your progress as a JSON file to back it up or move it to another device. Importing replaces the progress saved on this device — you will be asked to confirm first.</p>
        <div className="grid grid-cols-2 gap-2">
          <button onClick={exportProgress} className="py-3 rounded-xl glass text-sm font-bold flex items-center justify-center gap-2 hover:text-cyan-500">
            <Download className="w-4 h-4" /> Export progress
          </button>
          <button onClick={() => importRef.current?.click()} className="py-3 rounded-xl glass text-sm font-bold flex items-center justify-center gap-2 hover:text-cyan-500">
            <Upload className="w-4 h-4" /> Import progress
          </button>
        </div>
        <input ref={importRef} type="file" accept="application/json,.json" onChange={onImportFile} className="hidden" aria-hidden="true" tabIndex={-1} />
      </div>

      {/* Account Deletion */}
      <button
        onClick={() => setShowDeleteDialog(true)}
        className="w-full glass-strong rounded-2xl p-4 flex items-center gap-3 text-red-400 hover:bg-red-500/10 transition-colors animate-slide-up"
        style={{ animationDelay: '0.22s' }}
      >
        <Trash2 className="w-5 h-5" />
        <span className="font-medium text-sm">{user && !isGuest ? 'Delete account' : 'Clear guest data on this device'}</span>
      </button>

      {/* Logout */}
      <button aria-label="Log out"
        onClick={logout}
        className="w-full glass-strong rounded-2xl p-4 flex items-center gap-3 text-red-400 hover:bg-red-500/10 transition-colors animate-slide-up"
        style={{ animationDelay: '0.25s' }}
      >
        <LogOut className="w-5 h-5" />
        <span className="font-medium text-sm">{isGuest ? 'Exit Guest Mode' : 'Sign Out'}</span>
      </button>

      {pendingImport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Confirm import">
          <div className="absolute inset-0 bg-black/60 animate-fade-in" onClick={() => setPendingImport(null)} />
          <div className="relative glass-strong rounded-3xl p-6 max-w-sm w-full animate-scale-in">
            <h2 className="font-bold text-lg text-center mb-2">Replace progress on this device?</h2>
            <p className="text-sm text-muted-foreground text-center mb-4">
              This file contains {pendingImport.summary}. Importing will overwrite the progress
              currently saved on this device. This cannot be undone — export first if you want a backup.
            </p>
            <div className="flex gap-2">
              <button onClick={() => setPendingImport(null)} className="flex-1 py-3 rounded-xl glass text-cyan-500 font-medium text-sm">Cancel</button>
              <button onClick={confirmImport} className="flex-1 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-bold text-sm">Replace &amp; import</button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Account Modal */}
      {showDeleteDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 animate-fade-in" onClick={() => setShowDeleteDialog(false)} />
          <div className="relative glass-strong rounded-3xl p-6 max-w-sm w-full animate-scale-in">
            <button aria-label="Close" onClick={() => setShowDeleteDialog(false)} className="absolute top-3 right-3 p-1 rounded-lg text-muted-foreground hover:text-cyan-400 tap-target">
              <X className="w-4 h-4" />
            </button>
            <div className="w-14 h-14 rounded-full bg-red-500/15 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-7 h-7 text-red-400" />
            </div>
            <h2 className="font-bold text-lg text-center mb-2">{user && !isGuest ? 'Delete account?' : 'Clear guest data on this device?'}</h2>
            <p className="text-sm text-muted-foreground text-center mb-4">
              {user && !isGuest ? 'This permanently deletes your RoboCraft account, your synced progress, your leaderboard entry and your saved AI projects, and clears RoboCraft data on this device. Robot Gallery posts and problem reports you already sent are not deleted automatically — email us to remove those. This cannot be undone.' : 'You are a guest, so there is no account to delete. This permanently removes your progress, achievements and saved data from this device only. This cannot be undone.'}
            </p>
            <p className="text-xs text-muted-foreground text-center mb-3">
              Type <span className="font-bold text-red-400">DELETE</span> to confirm:
            </p>
            {deleteError && <p className="text-xs text-red-400 text-center mb-3">{deleteError}</p>}
            <input
              type="text"
              value={deleteConfirm}
              onChange={e => setDeleteConfirm(e.target.value)}
              placeholder="Type DELETE"
              className="w-full glass rounded-xl p-3 text-sm text-center font-bold text-foreground focus:outline-none focus:ring-1 focus:ring-red-500/50 mb-4"
            />
            {needsPassword && (
              <input
                type="password"
                value={deletePassword}
                onChange={e => setDeletePassword(e.target.value)}
                placeholder="Your password"
                autoComplete="current-password"
                aria-label="Your password"
                className="w-full glass rounded-xl p-3 text-sm text-center text-foreground focus:outline-none focus:ring-1 focus:ring-red-500/50 mb-4"
              />
            )}
            <div className="flex gap-2">
              <button onClick={() => { setShowDeleteDialog(false); setDeleteConfirm(''); setDeletePassword(''); setNeedsPassword(false); setDeleteError(''); }} className="flex-1 py-3 rounded-xl glass text-cyan-400 font-medium text-sm hover:bg-cyan-500/10 transition-colors">
                Cancel
              </button>
              <button
                onClick={handleDeleteAccount}
                disabled={deleteConfirm !== 'DELETE' || isDeleting || (needsPassword && !deletePassword)}
                className="flex-1 py-3 rounded-xl bg-red-600 text-white font-bold text-sm disabled:opacity-40 hover:bg-red-700 transition-colors"
              >
                {isDeleting ? (user && !isGuest ? 'Deleting...' : 'Clearing...') : (user && !isGuest ? 'Delete account' : 'Clear guest data')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}