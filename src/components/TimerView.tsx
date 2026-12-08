import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Activity,
  BookOpen,
  Calendar,
  Check,
  Clock,
  Flame,
  HelpCircle,
  Link2,
  ListChecks,
  Maximize2,
  Minimize2,
  Minus,
  Moon,
  Pause,
  PictureInPicture2,
  Play,
  Plus,
  Settings2,
  Share2,
  SlidersHorizontal,
  Square,
  Target,
  Trash2,
  Trophy,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import { useChaos } from '../store/useChaosStore';
import { SUBJECT_PALETTE } from '../data/syllabus';
import {
  addDaysStr,
  formatHMS,
  formatShortDuration,
  getMonthGridDates,
  playAlertTone,
  toDateStr,
} from '../utils/helpers';

export const TimerView: React.FC = () => {
  const {
    data,
    timer,
    setTimerMode,
    setCustomMinutes,
    setTimerSubject,
    setLinkedTask,
    setZenMode,
    startOrResumeTimer,
    pauseTimer,
    saveStoppedSession,
    discardStoppedSession,
    incrementSessionQuestion,
    setSessionQuestionsSolved,
    commitSessionQuestions,
    undoSessionQuestions,
    resetDailyQuestionsForDate,
    incrementDailyQuestion,
    setDailyQuestionCount,
    addManualSession,
    deleteSession,
    updateSettings,
    setDailySummaryOpen,
    logicalToday,
    analytics,
  } = useChaos();

  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [customInput, setCustomInput] = useState(timer.customMinutes);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [timelineOpen, setTimelineOpen] = useState(false);
  const [timelineDay, setTimelineDay] = useState<'today' | 'yesterday'>('today');
  const [manualOpen, setManualOpen] = useState(false);
  const [manualMins, setManualMins] = useState(45);
  const [manualSubj, setManualSubj] = useState('sub_physics');
  const [manualNote, setManualNote] = useState('');
  const [pipActive, setPipActive] = useState(false);
  const [subjFilter, setSubjFilter] = useState<'all' | '7d' | 'today'>('all');

  // Stop Timer Save / Discard modal state
  const [stopConfirmOpen, setStopConfirmOpen] = useState(false);
  const [stopNote, setStopNote] = useState('');

  const todayTasks = useMemo(
    () => data.tasks.filter((t) => t.date === logicalToday && !t.completed),
    [data.tasks, logicalToday]
  );

  const displaySeconds = useMemo(() => {
    if (timer.mode === 'flow') return timer.elapsedSeconds;
    if (timer.mode === 'pomodoro') {
      const limit =
        timer.pomodoroPhase === 'study'
          ? data.settings.pomodoroStudyMins * 60
          : data.settings.pomodoroBreakMins * 60;
      if (timer.overtimeSeconds > 0) return timer.overtimeSeconds;
      return Math.max(0, limit - timer.elapsedSeconds);
    }
    const target = timer.customMinutes * 60;
    return Math.max(0, target - timer.elapsedSeconds);
  }, [
    timer.mode,
    timer.elapsedSeconds,
    timer.pomodoroPhase,
    timer.overtimeSeconds,
    timer.customMinutes,
    data.settings.pomodoroStudyMins,
    data.settings.pomodoroBreakMins,
  ]);

  const modeSubtitle = useMemo(() => {
    if (timer.mode === 'flow') return 'FLOW STATE';
    if (timer.mode === 'pomodoro') {
      if (timer.overtimeSeconds > 0) return `BREAK OVERTIME · #${timer.pomodoroRound}`;
      return timer.pomodoroPhase === 'study'
        ? `Pomodoro (${data.settings.pomodoroStudyMins}m) · #${timer.pomodoroRound}`
        : `Break (${data.settings.pomodoroBreakMins}m) · #${timer.pomodoroRound}`;
    }
    return `Custom (${timer.customMinutes}m)`;
  }, [timer, data.settings.pomodoroStudyMins, data.settings.pomodoroBreakMins]);

  const todayQCounts = data.dailyQuestions[logicalToday]?.counts || {};
  const todayQTotal = Object.values(todayQCounts).reduce((a, b) => a + b, 0);
  const currentSubjQ = todayQCounts[timer.selectedSubjectId] || 0;
  const activeSubject = data.subjects.find((s) => s.id === timer.selectedSubjectId);
  const remainingDailyQ = Math.max(0, data.settings.dailyQuestionTarget - todayQTotal);
  const dailyPct = Math.min(
    100,
    Math.round((todayQTotal / Math.max(1, data.settings.dailyQuestionTarget)) * 100)
  );
  const sessionGoal = Math.max(1, data.settings.sessionQuestionTarget || 20);
  const sessionMaxAllowed = Math.min(sessionGoal, timer.sessionQuestionsSaved + remainingDailyQ);
  const sessionPct = Math.min(
    100,
    Math.round((timer.sessionQuestionsSolved / sessionGoal) * 100)
  );

  const requestStopTimer = () => {
    if (timer.isRunning && !timer.isPaused) {
      pauseTimer();
    }
    setStopConfirmOpen(true);
  };

  // Timeline sessions
  const timelineDate = timelineDay === 'today' ? logicalToday : addDaysStr(logicalToday, -1);
  const timelineSessions = useMemo(
    () => data.sessions.filter((s) => s.date === timelineDate),
    [data.sessions, timelineDate]
  );
  const longestSession = useMemo(
    () =>
      timelineSessions.reduce(
        (max, s) => (s.durationSeconds > max ? s.durationSeconds : max),
        0
      ),
    [timelineSessions]
  );
  const topSubjectTimeline = useMemo(() => {
    const map: Record<string, number> = {};
    timelineSessions.forEach((s) => {
      map[s.subjectId] = (map[s.subjectId] || 0) + s.durationSeconds;
    });
    const best = Object.entries(map).sort((a, b) => b[1] - a[1])[0];
    if (!best) return '—';
    return data.subjects.find((s) => s.id === best[0])?.name || best[0];
  }, [timelineSessions, data.subjects]);

  const nowDate = new Date();
  const monthGrid = useMemo(
    () => getMonthGridDates(nowDate.getFullYear(), nowDate.getMonth()),
    []
  );

  const subjectBreakdownMap = useMemo(() => {
    const map: Record<string, number> = {};
    const weekAgo = addDaysStr(logicalToday, -6);
    for (const s of data.sessions) {
      if (subjFilter === 'today' && s.date !== logicalToday) continue;
      if (subjFilter === '7d' && s.date < weekAgo) continue;
      map[s.subjectId] = (map[s.subjectId] || 0) + s.durationSeconds;
    }
    return map;
  }, [data.sessions, subjFilter, logicalToday]);

  const totalBreakdownSec = Object.values(subjectBreakdownMap).reduce((a, b) => a + b, 0);

  const openPiP = async () => {
    const docPip = (
      window as unknown as {
        documentPictureInPicture?: {
          requestWindow: (o: { width: number; height: number }) => Promise<Window>;
        };
      }
    ).documentPictureInPicture;
    if (docPip) {
      try {
        const pipWin = await docPip.requestWindow({ width: 300, height: 150 });
        pipWin.document.body.innerHTML = `<div style="font-family:Inter,sans-serif;background:#09090b;color:#fff;height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;margin:0;"><div style="font-size:11px;color:#f5853f;font-weight:800;letter-spacing:2px;">WINDHUJI TIMER</div><div style="font-size:36px;font-weight:900;margin-top:4px;">${formatHMS(
          displaySeconds
        )}</div></div>`;
        return;
      } catch {
        // fallback to in-app floating mini PiP
      }
    }
    setPipActive((v) => !v);
  };

  return (
    <div className="space-y-6">
      {/* Zen Mode Fullscreen Overlay (portaled to body so everything else vanishes & scrolling is locked) */}
      {timer.zenMode &&
        createPortal(
          <div className="fixed inset-0 z-[200] overflow-hidden bg-[#09090b] text-white flex flex-col items-center justify-center p-6 select-none animate-modal-pop">
          <button
            type="button"
            onClick={() => setZenMode(false)}
            className="absolute top-6 right-6 p-3 rounded-2xl bg-white/10 hover:bg-white/20 text-zinc-300 transition-transform active:scale-95"
            title="Exit Aesthetic Mode"
          >
            <Minimize2 className="w-5 h-5" />
          </button>
          <div className="text-xs font-extrabold uppercase tracking-[0.3em] text-brand-400 mb-3">
            {activeSubject?.name || 'Study'} · {modeSubtitle}
          </div>
          <div className="text-7xl sm:text-9xl font-black tracking-tight tabular-nums text-white drop-shadow-[0_0_40px_rgba(245,133,63,0.35)]">
            {formatHMS(displaySeconds)}
          </div>
          <div className="flex items-center gap-4 mt-10">
            {!timer.isRunning || timer.isPaused ? (
              <button
                type="button"
                onClick={startOrResumeTimer}
                className="w-16 h-16 rounded-full bg-brand-500 hover:bg-brand-600 text-white flex items-center justify-center shadow-xl transition-transform hover:-translate-y-0.5 active:scale-95"
              >
                <Play className="w-6 h-6 ml-0.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={pauseTimer}
                className="w-16 h-16 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-transform hover:-translate-y-0.5 active:scale-95"
              >
                <Pause className="w-6 h-6" />
              </button>
            )}
            {(timer.isRunning || timer.elapsedSeconds > 0) && (
              <button
                type="button"
                onClick={() => {
                  setZenMode(false);
                  requestStopTimer();
                }}
                className="w-16 h-16 rounded-full bg-rose-500/20 hover:bg-rose-500/35 text-rose-400 flex items-center justify-center transition-transform hover:-translate-y-0.5 active:scale-95"
              >
                <Square className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>,
        document.body
      )}

      {/* Floating Mini PiP Fallback */}
      {pipActive && !timer.zenMode && (
        <div className="fixed top-4 right-4 z-[85] w-56 rounded-2xl bg-[#121216] text-white border border-brand-500/40 p-3.5 shadow-2xl animate-modal-pop">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-widest text-brand-400">
            <span>PiP · {activeSubject?.short || 'STUDY'}</span>
            <button type="button" onClick={() => setPipActive(false)}>
              <X className="w-3.5 h-3.5 text-zinc-400" />
            </button>
          </div>
          <div className="text-2xl font-black tabular-nums mt-1">{formatHMS(displaySeconds)}</div>
          <div className="flex gap-2 mt-2">
            {!timer.isRunning || timer.isPaused ? (
              <button
                type="button"
                onClick={startOrResumeTimer}
                className="flex-1 py-1 rounded-lg bg-brand-500 text-white text-[11px] font-bold"
              >
                Start
              </button>
            ) : (
              <button
                type="button"
                onClick={pauseTimer}
                className="flex-1 py-1 rounded-lg bg-white/10 text-[11px] font-bold"
              >
                Pause
              </button>
            )}
            {(timer.isRunning || timer.elapsedSeconds > 0) && (
              <button
                type="button"
                onClick={requestStopTimer}
                className="px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-400 text-[11px] font-bold"
              >
                Stop
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Timer Card (exact ChaosPrep lining & highlights) */}
      <div className="glass-card rounded-[2rem] p-6 sm:p-8 relative">
        {/* Top-Right Toolbar + Centered Mode Capsule */}
        <div className="flex items-center justify-between mb-6 relative">
          <div className="hidden sm:block w-36" />
          <div className="flex p-1 rounded-2xl bg-zinc-100 dark:bg-[#0b0b0e] border border-zinc-200/80 dark:border-white/[0.08] text-xs font-bold mx-auto">
            <button
              type="button"
              onClick={() => setTimerMode('flow')}
              className={`px-4 py-1.5 rounded-xl transition-all active:scale-95 ${
                timer.mode === 'flow'
                  ? 'bg-white dark:bg-white/10 text-zinc-900 dark:text-white shadow-sm'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              Flow
            </button>
            <button
              type="button"
              onClick={() => setTimerMode('pomodoro')}
              className={`px-4 py-1.5 rounded-xl transition-all active:scale-95 ${
                timer.mode === 'pomodoro'
                  ? 'bg-white dark:bg-white/10 text-zinc-900 dark:text-white shadow-sm'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              Pomodoro
            </button>
            <button
              type="button"
              onClick={() => {
                setCustomInput(timer.customMinutes);
                setCustomModalOpen(true);
              }}
              className={`px-4 py-1.5 rounded-xl transition-all active:scale-95 ${
                timer.mode === 'custom'
                  ? 'bg-white dark:bg-white/10 text-zinc-900 dark:text-white shadow-sm'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              Custom
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setZenMode(true)}
              title="Aesthetic Mode"
              className="p-2.5 rounded-xl bg-zinc-100 dark:bg-white/[0.03] border border-zinc-200 dark:border-white/[0.08] hover:border-brand-500/40 text-zinc-500 hover:text-zinc-900 dark:hover:text-white transition-all hover:-translate-y-0.5 active:scale-95"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={openPiP}
              title="Picture in Picture"
              className="p-2.5 rounded-xl bg-zinc-100 dark:bg-white/[0.03] border border-zinc-200 dark:border-white/[0.08] hover:border-brand-500/40 text-zinc-500 hover:text-zinc-900 dark:hover:text-white transition-all hover:-translate-y-0.5 active:scale-95"
            >
              <PictureInPicture2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setDailySummaryOpen(true)}
              title="Share Summary"
              className="p-2.5 rounded-xl bg-zinc-100 dark:bg-white/[0.03] border border-zinc-200 dark:border-white/[0.08] hover:border-brand-500/40 text-zinc-500 hover:text-zinc-900 dark:hover:text-white transition-all hover:-translate-y-0.5 active:scale-95"
            >
              <Share2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              title="Timer Settings"
              className="p-2.5 rounded-xl bg-zinc-100 dark:bg-white/[0.03] border border-zinc-200 dark:border-white/[0.08] hover:border-brand-500/40 text-zinc-500 hover:text-zinc-900 dark:hover:text-white transition-all hover:-translate-y-0.5 active:scale-95"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Pomodoro Editable Durations */}
        {timer.mode === 'pomodoro' && !timer.isRunning && (
          <div className="flex items-center justify-center gap-4 mb-4 text-xs font-bold">
            <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-900">
              <span className="text-zinc-400">Study</span>
              <input
                type="number"
                min={1}
                max={180}
                value={data.settings.pomodoroStudyMins}
                onChange={(e) =>
                  updateSettings({ pomodoroStudyMins: Math.max(1, Number(e.target.value)) })
                }
                className="w-10 text-center bg-transparent focus:outline-none text-brand-500"
              />
              <span className="text-zinc-400">m</span>
            </label>
            <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-900">
              <span className="text-zinc-400">Break</span>
              <input
                type="number"
                min={1}
                max={60}
                value={data.settings.pomodoroBreakMins}
                onChange={(e) =>
                  updateSettings({ pomodoroBreakMins: Math.max(1, Number(e.target.value)) })
                }
                className="w-10 text-center bg-transparent focus:outline-none text-emerald-500"
              />
              <span className="text-zinc-400">m</span>
            </label>
          </div>
        )}

        {/* Center Clock Display (thick orange border + pill badge + white squircle play) */}
        <div className="flex flex-col items-center justify-center py-3">
          <div
            className={`px-10 sm:px-14 py-7 rounded-[1.85rem] border-[3.5px] border-brand-500 bg-white dark:bg-[#0d0d10] shadow-[0_0_50px_rgba(245,133,63,0.12)] text-center transition-all duration-300 ${
              timer.isRunning && !timer.isPaused ? 'animate-float-subtle' : ''
            }`}
          >
            <div className="text-5xl sm:text-7xl font-black tracking-tight tabular-nums text-zinc-900 dark:text-white">
              {formatHMS(displaySeconds)}
            </div>
            <div className="inline-block text-[10px] font-extrabold uppercase tracking-[0.2em] text-brand-500 mt-3 px-3 py-1 rounded-lg bg-brand-500/12 border border-brand-500/30">
              {modeSubtitle}
            </div>
          </div>

          {/* Play / Pause / Stop */}
          <div className="flex items-center gap-3.5 mt-6">
            {!timer.isRunning || timer.isPaused ? (
              <button
                type="button"
                onClick={startOrResumeTimer}
                className="w-16 h-14 rounded-2xl bg-zinc-900 dark:bg-white hover:opacity-95 text-white dark:text-zinc-900 flex items-center justify-center shadow-[0_0_25px_rgba(255,255,255,0.18)] transition-all hover:-translate-y-0.5 active:scale-95"
                title={timer.isPaused ? 'Resume' : 'Start Timer'}
              >
                <Play className="w-5 h-5 ml-0.5 fill-current" />
              </button>
            ) : (
              <button
                type="button"
                onClick={pauseTimer}
                className="w-16 h-14 rounded-2xl bg-zinc-200 dark:bg-white/15 hover:bg-zinc-300 dark:hover:bg-white/20 text-zinc-900 dark:text-white border border-white/10 flex items-center justify-center shadow-md transition-all hover:-translate-y-0.5 active:scale-95"
                title="Pause"
              >
                <Pause className="w-5 h-5" />
              </button>
            )}
            <button
              type="button"
              disabled={!timer.isRunning && timer.elapsedSeconds === 0}
              onClick={requestStopTimer}
              className="w-12 h-12 rounded-2xl bg-zinc-100 dark:bg-white/[0.04] border border-zinc-200 dark:border-white/[0.08] hover:border-rose-500/40 hover:text-rose-500 text-zinc-400 disabled:opacity-40 flex items-center justify-center transition-all hover:-translate-y-0.5 active:scale-95"
              title="Stop Timer (Save or Discard)"
            >
              <Square className="w-4 h-4 fill-current" />
            </button>
          </div>

          {/* Small Session Questions Popup (appears just below running timer) */}
          {timer.isRunning && (
            <div className="mt-5 w-full max-w-md rounded-2xl bg-white/95 dark:bg-zinc-900/95 border border-brand-500/35 shadow-xl p-3.5 space-y-2.5 animate-modal-pop">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="uppercase tracking-wider text-brand-500 font-extrabold">
                  Session Questions (Max {sessionMaxAllowed})
                </span>
                <label className="flex items-center gap-1.5">
                  <span className="text-zinc-400">Goal:</span>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={data.settings.sessionQuestionTarget || 20}
                    onChange={(e) => {
                      const nextGoal = Math.max(1, Number(e.target.value) || 1);
                      updateSettings({ sessionQuestionTarget: nextGoal });
                      if (timer.sessionQuestionsSolved > nextGoal) {
                        setSessionQuestionsSolved(nextGoal);
                      }
                    }}
                    aria-label="Session Question Goal"
                    className="w-12 px-1.5 py-0.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-center font-black text-brand-500"
                  />
                  <span className="text-zinc-400">Qs</span>
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-bold text-zinc-400 mr-0.5">Done:</span>
                  <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800 px-1.5 py-1 rounded-xl">
                    <button
                      type="button"
                      disabled={timer.sessionQuestionsSolved <= 0}
                      onClick={() => incrementSessionQuestion(-1)}
                      className="p-1 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-700 disabled:opacity-30 active:scale-95"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <input
                      type="number"
                      min={0}
                      max={sessionMaxAllowed}
                      value={timer.sessionQuestionsSolved}
                      onChange={(e) =>
                        setSessionQuestionsSolved(Math.max(0, Number(e.target.value) || 0))
                      }
                      aria-label="Session Questions Done"
                      className="w-11 text-center bg-transparent text-xs font-black focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={timer.sessionQuestionsSolved >= sessionMaxAllowed}
                      onClick={() => incrementSessionQuestion(1)}
                      className="p-1 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-700 disabled:opacity-30 active:scale-95"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                  <button
                    type="button"
                    disabled={timer.sessionQuestionsSolved >= sessionMaxAllowed}
                    onClick={() => incrementSessionQuestion(5)}
                    className="px-2 py-1 rounded-lg bg-brand-500/15 hover:bg-brand-500 hover:text-white text-brand-500 disabled:opacity-30 text-[11px] font-extrabold transition-colors"
                  >
                    +5
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  {timer.sessionQuestionsSaved > 0 && (
                    <button
                      type="button"
                      onClick={undoSessionQuestions}
                      title="Reverse saved questions from this session"
                      className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-rose-500/15 hover:bg-rose-500/25 text-rose-500"
                    >
                      Undo
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={timer.sessionQuestionsSolved === timer.sessionQuestionsSaved}
                    onClick={commitSessionQuestions}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1 transition-all active:scale-95 ${
                      timer.sessionQuestionsSolved === timer.sessionQuestionsSaved
                        ? timer.sessionQuestionsSaved > 0
                          ? 'bg-emerald-500/15 text-emerald-500 cursor-default'
                          : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-400'
                        : 'bg-brand-500 hover:bg-brand-600 text-white shadow-sm'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                    {timer.sessionQuestionsSolved === timer.sessionQuestionsSaved &&
                    timer.sessionQuestionsSaved > 0
                      ? 'Saved'
                      : timer.sessionQuestionsSaved > 0
                        ? 'Update'
                        : 'Save'}
                  </button>
                </div>
              </div>

              <div className="h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-brand-500 transition-all duration-300"
                  style={{ width: `${sessionPct}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Stacked ChaosPrep Cards: SUBJECT / LINK TASK / DAILY QUESTIONS */}
        <div className="mt-8 max-w-xl mx-auto space-y-3">
          {/* SUBJECT Card */}
          <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-[#0d0d10] border border-zinc-200 dark:border-white/[0.07] space-y-2.5">
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-zinc-400">
              <BookOpen className="w-3.5 h-3.5" /> Subject
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {data.subjects.map((sub) => {
                const pal = SUBJECT_PALETTE[sub.colorKey] || SUBJECT_PALETTE.blue;
                const active = timer.selectedSubjectId === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setTimerSubject(sub.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-2 transition-all hover:-translate-y-0.5 active:scale-95 ${
                      active
                        ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 border-transparent shadow-sm'
                        : 'bg-zinc-100 dark:bg-white/[0.04] border-zinc-200 dark:border-white/[0.07] text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white'
                    }`}
                  >
                    {!active && <span className={`w-2 h-2 rounded-full ${pal.dot}`} />}
                    {sub.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* LINK TASK Card */}
          <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-[#0d0d10] border border-zinc-200 dark:border-white/[0.07] space-y-2.5">
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-zinc-400">
              <Link2 className="w-3.5 h-3.5" /> Link Task
            </div>
            <select
              value={timer.linkedTaskId}
              onChange={(e) => setLinkedTask(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#141418] border border-zinc-200 dark:border-white/[0.08] text-xs font-bold"
            >
              <option value="">
                {todayTasks.length === 0 ? '+ No pending tasks today' : 'Select today task...'}
              </option>
              {todayTasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>

          {/* DAILY QUESTIONS Card (ONLY Today's Question Target + Reverse/Reset controls) */}
          {data.settings.showDailyQuestionsInTimer && (
            <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-[#0d0d10] border border-zinc-200 dark:border-white/[0.07] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                  <HelpCircle className="w-3.5 h-3.5" /> Daily Questions
                  {activeSubject && (
                    <span className="ml-1 px-2 py-0.5 rounded bg-zinc-200 dark:bg-white/[0.07] text-zinc-700 dark:text-zinc-200">
                      {activeSubject.short}: {currentSubjQ}
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-white dark:bg-white/[0.04] border border-zinc-200 dark:border-white/[0.08]">
                  Target: <span className="font-black text-brand-500">{data.settings.dailyQuestionTarget}</span>
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold">
                  <span className="text-base font-black text-zinc-900 dark:text-white">
                    {todayQTotal} / {data.settings.dailyQuestionTarget}
                  </span>{' '}
                  <span className="text-zinc-400">Today ({dailyPct}%)</span>
                </div>

                {/* Editable Today Target + Quick Presets */}
                <div className="flex flex-wrap items-center gap-1 text-[11px] font-bold">
                  {[25, 50, 75, 100].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => updateSettings({ dailyQuestionTarget: preset })}
                      className={`px-2 py-1 rounded-lg border transition-all ${
                        data.settings.dailyQuestionTarget === preset
                          ? 'bg-brand-500 text-white border-brand-500'
                          : 'bg-white dark:bg-white/[0.04] border-zinc-200 dark:border-white/[0.07] text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                  <input
                    type="number"
                    min={1}
                    max={999}
                    value={data.settings.dailyQuestionTarget}
                    onChange={(e) =>
                      updateSettings({
                        dailyQuestionTarget: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                    aria-label="Custom Daily Question Target"
                    className="w-13 px-2 py-1 rounded-lg bg-white dark:bg-white/[0.04] border border-zinc-200 dark:border-white/[0.08] text-center font-black text-brand-500"
                  />
                </div>
              </div>

              {/* Direct Reverse / Adjust Controls for Today */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-[11px] font-bold text-zinc-400">
                    Adjust {activeSubject?.short || 'Subject'}:
                  </span>
                  <div className="flex items-center gap-1 bg-white dark:bg-[#141418] px-1.5 py-1 rounded-xl border border-zinc-200 dark:border-white/[0.08]">
                    <button
                      type="button"
                      disabled={currentSubjQ <= 0}
                      onClick={() => incrementDailyQuestion(logicalToday, timer.selectedSubjectId, -1)}
                      aria-label="Decrease today count"
                      className="p-1 rounded-lg hover:bg-zinc-100 dark:hover:bg-white/10 disabled:opacity-30"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <input
                      type="number"
                      min={0}
                      max={data.settings.dailyQuestionTarget}
                      value={currentSubjQ}
                      onChange={(e) =>
                        setDailyQuestionCount(
                          logicalToday,
                          timer.selectedSubjectId,
                          Math.max(0, Number(e.target.value) || 0)
                        )
                      }
                      aria-label="Today subject question count"
                      className="w-11 text-center bg-transparent text-xs font-black focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={todayQTotal >= data.settings.dailyQuestionTarget}
                      onClick={() => incrementDailyQuestion(logicalToday, timer.selectedSubjectId, 1)}
                      aria-label="Increase today count"
                      className="p-1 rounded-lg hover:bg-zinc-100 dark:hover:bg-white/10 disabled:opacity-30"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                  {todayQTotal > 0 && (
                    <button
                      type="button"
                      onClick={() => resetDailyQuestionsForDate(logicalToday)}
                      className="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-500 text-[11px] font-bold"
                    >
                      Reset Today
                    </button>
                  )}
                </div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  Max {data.settings.dailyQuestionTarget} today
                </div>
              </div>

              <div className="h-1.5 rounded-full bg-zinc-200 dark:bg-white/[0.06] overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${dailyPct}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Today's Timeline Card */}
      <div className="glass-card rounded-3xl p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-brand-500/12 border border-brand-500/20 text-brand-500 flex items-center justify-center shrink-0">
            <ListChecks className="w-5 h-5" />
          </div>
          <div>
            <div className="text-base font-extrabold">Today&apos;s Timeline</div>
            <div className="text-xs text-zinc-500">
              View your sessions, add manual logs, and track daily progress.
              {timelineSessions.length > 0 && (
                <span className="ml-1.5 font-bold text-brand-500">
                  ({timelineSessions.length} · {formatShortDuration(analytics.todaySec)})
                </span>
              )}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setTimelineOpen(true)}
          className="px-4 py-2 rounded-xl text-[11px] font-extrabold uppercase tracking-wider bg-brand-500/10 hover:bg-brand-500 hover:text-white text-brand-500 border border-brand-500/20 transition-all hover:-translate-y-0.5 active:scale-95"
        >
          View Timeline →
        </button>
      </div>

      {/* 8 KPI Cards (Centered icon + hover tooltip matching ChaosPrep) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          {
            label: 'Study Streak',
            value: `${analytics.streak} Days`,
            icon: Flame,
            color: 'text-rose-500',
            tip: 'Consecutive days with logged study sessions.',
          },
          {
            label: 'Focused Today',
            value: formatShortDuration(analytics.todaySec),
            icon: Clock,
            color: 'text-rose-500',
            tip: 'Total time spent in flow state today.',
          },
          {
            label: '7-Day Avg',
            value: formatShortDuration(analytics.sevenAvg),
            icon: Activity,
            color: 'text-blue-500',
            tip: 'Average daily focus duration over the last 7 days.',
          },
          {
            label: '7-Day Peak',
            value: formatShortDuration(analytics.sevenPeak),
            icon: Trophy,
            color: 'text-emerald-500',
            tip: 'Best single study day in the last 7 days.',
          },
          {
            label: 'Consistency (30d)',
            value: `${analytics.consistency30}%`,
            icon: Target,
            color: 'text-rose-500',
            tip: 'Percentage of active study days over the past 30 days.',
          },
          {
            label: 'Avg Session',
            value: formatShortDuration(analytics.avgSessionSec),
            icon: Zap,
            color: 'text-indigo-500',
            tip: 'Average length of each completed study block.',
          },
          {
            label: 'Chronotype',
            value: analytics.chronotype,
            icon: Moon,
            color: 'text-purple-500',
            tip: 'Detected peak study rhythm based on your session hours.',
          },
          {
            label: 'Wknd vs Wkdy',
            value: analytics.wkndVsWkdy,
            icon: Calendar,
            color: 'text-amber-500',
            tip: 'Comparison of weekend vs weekday average focus.',
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="glass-card rounded-2xl p-4 text-center relative group cursor-default"
          >
            {/* Hover Tooltip */}
            <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-all duration-150 -translate-y-1 group-hover:translate-y-0 absolute -top-11 left-1/2 -translate-x-1/2 z-20 px-3 py-1.5 rounded-xl bg-zinc-900 text-white text-[10px] font-bold whitespace-nowrap shadow-xl">
              {kpi.tip}
            </div>
            <kpi.icon
              className={`w-4 h-4 mx-auto mb-1.5 ${kpi.color} transition-transform duration-200 group-hover:scale-115 group-hover:-rotate-6`}
            />
            <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
              {kpi.label}
            </div>
            <div className="text-xl font-black mt-0.5 text-zinc-900 dark:text-white">
              {kpi.value}
            </div>
          </div>
        ))}
      </div>

      {/* Study Trends & 30-Day Momentum (Smooth SVG Area Curve) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="glass-card rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold">Study Trends</h3>
            <span className="text-[10px] font-bold uppercase px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-white/5 border border-zinc-200 dark:border-white/10 text-zinc-500">
              This Week
            </span>
          </div>
          <div className="h-40 flex items-end justify-between gap-2 pt-4">
            {analytics.last7Days.map((day) => {
              const maxSec = Math.max(3600, ...analytics.last7Days.map((d) => d.seconds));
              const hPct = Math.round((day.seconds / maxSec) * 100);
              return (
                <div key={day.date} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group">
                  <div
                    title={`${day.date}: ${formatShortDuration(day.seconds)}`}
                    className="w-full max-w-[28px] rounded-t-lg bg-brand-500/80 transition-all duration-300 group-hover:bg-brand-500 group-hover:scale-y-105 origin-bottom"
                    style={{ height: `${Math.max(4, hPct)}%` }}
                  />
                  <span className="text-[10px] font-bold text-zinc-400">{day.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="glass-card rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold">30-Day Momentum</h3>
            <span className="text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-white/5 border border-zinc-200 dark:border-white/10 text-brand-500">
              30D TOTAL: {Math.floor(analytics.total30Sec / 3600)}H{' '}
              {Math.floor((analytics.total30Sec % 3600) / 60)}M
            </span>
          </div>
          {(() => {
            const max30 = Math.max(3600, ...analytics.last30Days.map((d) => d.seconds));
            const pts = analytics.last30Days.map((d, i) => {
              const x = (i / 29) * 300;
              const y = 100 - (d.seconds / max30) * 84;
              return `${x.toFixed(1)},${y.toFixed(1)}`;
            });
            const areaPts = `0,100 ${pts.join(' ')} 300,100`;
            return (
              <div className="space-y-1.5">
                <svg viewBox="0 0 300 105" className="w-full h-36 overflow-visible">
                  <defs>
                    <linearGradient id="momentumFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="rgb(var(--brand-500))" stopOpacity="0.32" />
                      <stop offset="100%" stopColor="rgb(var(--brand-500))" stopOpacity="0.02" />
                    </linearGradient>
                  </defs>
                  {[25, 50, 75, 100].map((y) => (
                    <line
                      key={y}
                      x1="0"
                      y1={y}
                      x2="300"
                      y2={y}
                      stroke="currentColor"
                      strokeOpacity="0.07"
                      strokeWidth="1"
                    />
                  ))}
                  <polygon points={areaPts} fill="url(#momentumFill)" />
                  <polyline
                    fill="none"
                    stroke="rgb(var(--brand-500))"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    points={pts.join(' ')}
                  />
                </svg>
                <div className="flex justify-between text-[10px] font-bold text-zinc-400">
                  <span>{analytics.last30Days[0]?.date.slice(5)}</span>
                  <span>{analytics.last30Days[14]?.date.slice(5)}</span>
                  <span>{analytics.last30Days[29]?.date.slice(5)}</span>
                </div>
              </div>
            );
          })()}
        </div>
      </div>

      {/* Monthly Focus Heatmap + Deep Insights + Subject Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="glass-card rounded-3xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold">Monthly Focus Heatmap</h3>
            <span className="text-[11px] font-bold uppercase text-zinc-400">
              {nowDate.toLocaleDateString([], { month: 'short', year: 'numeric' })}
            </span>
          </div>
          <div className="grid grid-cols-7 gap-1.5 text-center">
            {['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'].map((d) => (
              <div key={d} className="text-[9px] font-extrabold text-zinc-400">
                {d}
              </div>
            ))}
            {monthGrid.slice(0, 35).map((dt) => {
              const dStr = toDateStr(dt);
              const sec = analytics.byDate[dStr] || 0;
              const inMonth = dt.getMonth() === nowDate.getMonth();
              const isTodayTile = dStr === logicalToday;
              return (
                <div
                  key={dStr}
                  title={`${dStr}: ${formatShortDuration(sec)}`}
                  className={`h-11 rounded-xl p-1 flex flex-col justify-between transition-transform hover:scale-105 ${
                    !inMonth ? 'opacity-25' : ''
                  } ${
                    isTodayTile ? 'border-2 border-brand-500' : 'border border-transparent'
                  } ${
                    sec === 0
                      ? 'bg-zinc-100 dark:bg-zinc-900 text-zinc-400'
                      : sec < 3600
                        ? 'bg-brand-500/15 text-brand-600 dark:text-brand-400'
                        : sec < 10800
                          ? 'bg-brand-500/65 text-white'
                          : 'bg-brand-500 text-white'
                  }`}
                >
                  <span className="text-[8px] font-bold text-left leading-none opacity-65">
                    {dt.getDate()}
                  </span>
                  <span className="text-[9px] font-extrabold leading-none pb-0.5">
                    {sec === 0 ? 'OFF' : formatShortDuration(sec)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="glass-card rounded-3xl p-5 space-y-4">
          <h3 className="text-sm font-extrabold">Deep Insights</h3>
          <div className="space-y-3">
            <div className="p-3.5 rounded-2xl bg-zinc-100/70 dark:bg-zinc-900/70">
              <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                Peak Focus Time
              </div>
              <div className="text-lg font-black mt-0.5 text-brand-500">
                {analytics.peakTimeLabel}
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-zinc-100/70 dark:bg-zinc-900/70">
              <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                Most Productive Day
              </div>
              <div className="text-lg font-black mt-0.5">{analytics.bestDay}</div>
            </div>
          </div>
        </div>

        <div className="glass-card rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold">Subject Breakdown</h3>
            <select
              value={subjFilter}
              onChange={(e) => setSubjFilter(e.target.value as typeof subjFilter)}
              className="px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-900 text-[11px] font-bold"
            >
              <option value="all">All Time</option>
              <option value="7d">7 Days</option>
              <option value="today">Today</option>
            </select>
          </div>
          {totalBreakdownSec === 0 ? (
            <div className="text-xs text-zinc-500 py-8 text-center">
              Start a timer session to see subject breakdown.
            </div>
          ) : (
            <div className="space-y-2.5">
              {data.subjects.map((sub) => {
                const sec = subjectBreakdownMap[sub.id] || 0;
                const pct = Math.round((sec / totalBreakdownSec) * 100);
                const pal = SUBJECT_PALETTE[sub.colorKey] || SUBJECT_PALETTE.blue;
                return (
                  <div key={sub.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span>{sub.name}</span>
                      <span>
                        {formatShortDuration(sec)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${pct}%`, backgroundColor: pal.hex }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Stop Timer: Save vs Discard Modal */}
      {stopConfirmOpen && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-[2rem] bg-white dark:bg-[#141417] border border-zinc-200 dark:border-white/10 p-6 space-y-4 shadow-2xl animate-modal-pop">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">Stop Study Session</h3>
              <button
                type="button"
                onClick={() => setStopConfirmOpen(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-zinc-100 dark:bg-zinc-900 flex items-center justify-between">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                  {activeSubject?.name || 'Study'} · {modeSubtitle}
                </div>
                <div className="text-2xl font-black tabular-nums text-brand-500 mt-0.5">
                  {formatHMS(timer.elapsedSeconds)}
                </div>
              </div>
              <div className="text-right text-xs">
                <div className="text-zinc-400 font-bold">Session Qs</div>
                <div className="font-black text-base">
                  {timer.sessionQuestionsSolved} / {sessionGoal}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-1.5">
                Session Note (Optional)
              </label>
              <input
                type="text"
                value={stopNote}
                onChange={(e) => setStopNote(e.target.value)}
                placeholder="What did you finish? (e.g. 25 Rotational PYQs)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs font-medium"
                autoFocus
              />
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setStopConfirmOpen(false);
                  startOrResumeTimer();
                }}
                className="py-2.5 rounded-xl text-xs font-bold bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-800"
              >
                Resume
              </button>
              <button
                type="button"
                onClick={() => {
                  discardStoppedSession();
                  setStopNote('');
                  setStopConfirmOpen(false);
                }}
                className="py-2.5 rounded-xl text-xs font-bold bg-rose-500/15 hover:bg-rose-500/25 text-rose-500 flex items-center justify-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" /> Discard
              </button>
              <button
                type="button"
                onClick={() => {
                  saveStoppedSession(stopNote);
                  setStopNote('');
                  setStopConfirmOpen(false);
                }}
                className="py-2.5 rounded-xl text-xs font-bold bg-brand-500 hover:bg-brand-600 text-white flex items-center justify-center gap-1 shadow-md"
              >
                <Check className="w-3.5 h-3.5" /> Save Time
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Set Custom Timer Modal */}
      {customModalOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-[2rem] bg-white dark:bg-[#141417] border border-zinc-200 dark:border-white/10 p-6 space-y-4 shadow-2xl animate-modal-pop">
            <h3 className="text-base font-extrabold">Set Custom Timer</h3>
            <p className="text-xs text-zinc-500">Enter timer duration in minutes:</p>
            <input
              type="number"
              min={1}
              max={600}
              value={customInput}
              onChange={(e) => setCustomInput(Number(e.target.value))}
              className="w-full px-4 py-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm font-bold"
              autoFocus
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCustomModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-zinc-500"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setCustomMinutes(customInput);
                  setTimerMode('custom');
                  setCustomModalOpen(false);
                }}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-brand-500 text-white"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Timer Settings Modal */}
      {settingsOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-[2rem] bg-white dark:bg-[#141417] border border-zinc-200 dark:border-white/10 p-6 space-y-4 shadow-2xl animate-modal-pop">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold flex items-center gap-2">
                <Settings2 className="w-4 h-4 text-brand-500" /> Timer Settings
              </h3>
              <button type="button" onClick={() => setSettingsOpen(false)}>
                <X className="w-4 h-4 text-zinc-400" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <label className="flex items-center justify-between p-3 rounded-xl bg-zinc-100 dark:bg-zinc-900">
                <span className="font-bold">Question Targets Sheet</span>
                <input
                  type="checkbox"
                  checked={data.settings.showDailyQuestionsInTimer}
                  onChange={(e) =>
                    updateSettings({ showDailyQuestionsInTimer: e.target.checked })
                  }
                  className="fancy-checkbox"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded-xl bg-zinc-100 dark:bg-zinc-900">
                <span className="font-bold">Daily Question Target</span>
                <input
                  type="number"
                  min={1}
                  value={data.settings.dailyQuestionTarget}
                  onChange={(e) =>
                    updateSettings({ dailyQuestionTarget: Math.max(1, Number(e.target.value)) })
                  }
                  className="w-20 px-2 py-1 rounded-lg bg-white dark:bg-zinc-800 text-center font-bold"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded-xl bg-zinc-100 dark:bg-zinc-900">
                <span className="font-bold">Break Overtime Counter (Pomodoro)</span>
                <input
                  type="checkbox"
                  checked={data.settings.breakOvertimeCounter}
                  onChange={(e) => updateSettings({ breakOvertimeCounter: e.target.checked })}
                  className="fancy-checkbox"
                />
              </label>

              <div className="p-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold">Completion Alert Sound</span>
                  <button
                    type="button"
                    onClick={() =>
                      playAlertTone(data.settings.alertSound, data.settings.alertVolume)
                    }
                    className="px-2.5 py-1 rounded-lg bg-brand-500 text-white font-bold flex items-center gap-1"
                  >
                    <Volume2 className="w-3 h-3" /> Test
                  </button>
                </div>
                <select
                  value={data.settings.alertSound}
                  onChange={(e) =>
                    updateSettings({
                      alertSound: e.target.value as typeof data.settings.alertSound,
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-white dark:bg-zinc-800 font-bold"
                >
                  <option value="Modern Chime (Harmonic)">Modern Chime (Harmonic)</option>
                  <option value="Soft Zen Bell">Soft Zen Bell</option>
                  <option value="Digital Crisp">Digital Crisp</option>
                </select>
              </div>

              <div className="p-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 space-y-1.5">
                <div className="flex items-center justify-between font-bold">
                  <span>Alert Loudness</span>
                  <span>{data.settings.alertVolume}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={data.settings.alertVolume}
                  onChange={(e) => updateSettings({ alertVolume: Number(e.target.value) })}
                  className="w-full accent-brand-500"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Timeline Modal */}
      {timelineOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-[2rem] bg-white dark:bg-[#141417] border border-zinc-200 dark:border-white/10 p-6 space-y-4 shadow-2xl max-h-[85vh] flex flex-col animate-modal-pop">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Calendar className="w-4 h-4 text-brand-500" />
                <h3 className="text-base font-extrabold">Session Timeline</h3>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex p-0.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setTimelineDay('today')}
                    className={`px-3 py-1 rounded-lg ${
                      timelineDay === 'today' ? 'bg-brand-500 text-white' : 'text-zinc-500'
                    }`}
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    onClick={() => setTimelineDay('yesterday')}
                    className={`px-3 py-1 rounded-lg ${
                      timelineDay === 'yesterday' ? 'bg-brand-500 text-white' : 'text-zinc-500'
                    }`}
                  >
                    Yesterday
                  </button>
                </div>
                <button type="button" onClick={() => setTimelineOpen(false)}>
                  <X className="w-4 h-4 text-zinc-400" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="p-3 rounded-xl bg-zinc-100 dark:bg-zinc-900">
                <div className="text-[10px] font-bold text-zinc-400 uppercase">Sessions</div>
                <div className="font-black text-base">{timelineSessions.length}</div>
              </div>
              <div className="p-3 rounded-xl bg-zinc-100 dark:bg-zinc-900">
                <div className="text-[10px] font-bold text-zinc-400 uppercase">Longest</div>
                <div className="font-black text-base">{formatShortDuration(longestSession)}</div>
              </div>
              <div className="p-3 rounded-xl bg-zinc-100 dark:bg-zinc-900">
                <div className="text-[10px] font-bold text-zinc-400 uppercase">Top Subject</div>
                <div className="font-black text-base truncate">{topSubjectTimeline}</div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setManualOpen((v) => !v)}
                className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand-500/15 text-brand-500 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add Manual Session
              </button>
            </div>

            {manualOpen && (
              <div className="p-3 rounded-2xl bg-zinc-100 dark:bg-zinc-900 space-y-2 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={manualSubj}
                    onChange={(e) => setManualSubj(e.target.value)}
                    className="px-2.5 py-2 rounded-lg bg-white dark:bg-zinc-800 font-bold"
                  >
                    {data.subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    value={manualMins}
                    onChange={(e) => setManualMins(Number(e.target.value))}
                    placeholder="Minutes"
                    className="px-2.5 py-2 rounded-lg bg-white dark:bg-zinc-800 font-bold"
                  />
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={manualNote}
                    onChange={(e) => setManualNote(e.target.value)}
                    placeholder="Session note..."
                    className="flex-1 px-2.5 py-2 rounded-lg bg-white dark:bg-zinc-800"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const now = Date.now();
                      addManualSession({
                        date: timelineDate,
                        startTime: now - manualMins * 60000,
                        endTime: now,
                        durationSeconds: Math.max(60, manualMins * 60),
                        subjectId: manualSubj,
                        mode: 'flow',
                        note: manualNote.trim() || undefined,
                      });
                      setManualNote('');
                      setManualOpen(false);
                    }}
                    className="px-4 py-2 rounded-lg bg-brand-500 text-white font-bold"
                  >
                    Save
                  </button>
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto space-y-2">
              {timelineSessions.length === 0 ? (
                <div className="text-xs text-zinc-500 text-center py-8">
                  No study sessions logged on {timelineDate}.
                </div>
              ) : (
                timelineSessions.map((s) => {
                  const sub = data.subjects.find((x) => x.id === s.subjectId);
                  return (
                    <div
                      key={s.id}
                      className="flex items-center justify-between p-3 rounded-2xl bg-zinc-100/80 dark:bg-zinc-900 text-xs"
                    >
                      <div>
                        <div className="font-bold">
                          {sub?.name || s.subjectId}{' '}
                          <span className="text-brand-500">
                            · {formatShortDuration(s.durationSeconds)}
                          </span>
                          {typeof s.questionsSolved === 'number' && s.questionsSolved > 0 && (
                            <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-500 font-bold">
                              {s.questionsSolved} Qs
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-zinc-500">
                          {new Date(s.startTime).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                          {s.linkedTaskTitle ? ` · ${s.linkedTaskTitle}` : ''}
                          {s.note ? ` · "${s.note}"` : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteSession(s.id)}
                        className="text-zinc-400 hover:text-rose-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
