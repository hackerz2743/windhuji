import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, FileText, Plus, Trash2 } from 'lucide-react';
import { useChaos } from '../store/useChaosStore';
import { SUBJECT_PALETTE } from '../data/syllabus';
import {
  addDaysStr,
  getMonthGridDates,
  getWeekDates,
  toDateStr,
} from '../utils/helpers';

export const PlannerView: React.FC = () => {
  const {
    data,
    logicalToday,
    openAddTaskModal,
    toggleTask,
    updateTask,
    deleteTask,
    setDailySummaryOpen,
  } = useChaos();

  const [mode, setMode] = useState<'month' | 'week'>('month');
  const [anchorDate, setAnchorDate] = useState(logicalToday);
  const [dragTaskId, setDragTaskId] = useState<string | null>(null);

  const [aYear, aMonth] = anchorDate.split('-').map(Number);

  const monthDates = useMemo(() => getMonthGridDates(aYear, aMonth - 1), [aYear, aMonth]);
  const weekDates = useMemo(() => getWeekDates(anchorDate), [anchorDate]);

  const heading = useMemo(() => {
    if (mode === 'month') {
      return new Date(aYear, aMonth - 1, 1).toLocaleDateString([], {
        month: 'long',
        year: 'numeric',
      });
    }
    const first = weekDates[0];
    const last = weekDates[6];
    return `${first.toLocaleDateString([], { month: 'short', day: 'numeric' })} – ${last.toLocaleDateString([], {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })}`;
  }, [mode, aYear, aMonth, weekDates]);

  const stepNav = (dir: -1 | 1) => {
    if (mode === 'month') {
      const dt = new Date(aYear, aMonth - 1 + dir, 1);
      setAnchorDate(toDateStr(dt));
    } else {
      setAnchorDate(addDaysStr(anchorDate, dir * 7));
    }
  };

  const now = new Date();
  const currentHourFraction = now.getHours() + now.getMinutes() / 60;

  return (
    <div className="space-y-4">
      {/* Header Toolbar (ChaosPrep bordered bar) */}
      <div className="glass-card rounded-2xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex items-center rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-100/70 dark:bg-white/[0.03] overflow-hidden">
            <button
              type="button"
              onClick={() => stepNav(-1)}
              aria-label="Previous"
              className="p-2 hover:bg-zinc-200/70 dark:hover:bg-white/5 text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setAnchorDate(logicalToday)}
              className="px-3 py-1.5 text-xs font-extrabold border-x border-zinc-200 dark:border-white/10 hover:bg-zinc-200/70 dark:hover:bg-white/5"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => stepNav(1)}
              aria-label="Next"
              className="p-2 hover:bg-zinc-200/70 dark:hover:bg-white/5 text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <h1 className="text-base sm:text-lg font-extrabold tracking-tight">
            {heading}
          </h1>
        </div>

        {/* Mode Segmented Toggle + Daily Report */}
        <div className="flex items-center gap-2.5">
          <div className="flex items-center p-1 rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-100/70 dark:bg-[#0b0b0e] gap-1">
            <button
              type="button"
              onClick={() => setMode('month')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                mode === 'month'
                  ? 'bg-white dark:bg-white/10 text-zinc-900 dark:text-white shadow-sm'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              Month
            </button>
            <button
              type="button"
              onClick={() => setMode('week')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                mode === 'week'
                  ? 'bg-white dark:bg-white/10 text-zinc-900 dark:text-white shadow-sm'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              Week
            </button>
          </div>

          <button
            type="button"
            onClick={() => setDailySummaryOpen(true)}
            className="px-3.5 py-2 rounded-xl text-xs font-extrabold border border-zinc-200 dark:border-white/10 bg-zinc-100/70 dark:bg-[#0b0b0e] hover:border-brand-500/40 text-zinc-700 dark:text-zinc-200 flex items-center gap-1.5 transition-colors"
          >
            <FileText className="w-3.5 h-3.5 text-brand-500" />
            Daily Report
          </button>
        </div>
      </div>

      {/* MONTH VIEW */}
      {mode === 'month' && (
        <div className="space-y-2">
          <div className="grid grid-cols-7 gap-2 px-1">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
              <div
                key={d}
                className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 px-2"
              >
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-7 gap-2">
            {monthDates.map((dt) => {
              const dStr = toDateStr(dt);
              const inMonth = dt.getMonth() === aMonth - 1;
              const isToday = dStr === logicalToday;
              const dayTasks = data.tasks.filter((t) => t.date === dStr);
              const dayName = dt.toLocaleDateString([], { weekday: 'short' });

              return (
                <div
                  key={dStr}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragTaskId) {
                      updateTask(dragTaskId, { date: dStr });
                      setDragTaskId(null);
                    }
                  }}
                  className={`day-card group min-h-[126px] rounded-2xl p-2.5 border flex flex-col justify-between transition-all ${
                    isToday
                      ? 'border-brand-500/60 ring-1 ring-brand-500/30'
                      : 'border-zinc-200/80 dark:border-white/10'
                  } ${!inMonth ? 'opacity-45' : ''}`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span
                        className={`text-xs font-bold px-1.5 py-0.5 rounded-lg ${
                          isToday
                            ? 'bg-brand-500 text-white'
                            : 'text-zinc-500 dark:text-zinc-400'
                        }`}
                      >
                        <span className="sm:hidden">{dayName} </span>
                        {dt.getDate()}
                      </span>
                      <button
                        type="button"
                        onClick={() => openAddTaskModal(dStr)}
                        className="opacity-0 group-hover:opacity-100 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-zinc-200/80 dark:bg-white/10 text-zinc-700 dark:text-zinc-200 transition-opacity flex items-center gap-0.5"
                      >
                        <Plus className="w-3 h-3" /> Add Task
                      </button>
                    </div>

                    <div className="space-y-1">
                      {dayTasks.map((task) => {
                        const sub = data.subjects.find((s) => s.id === task.subjectId);
                        const pal = SUBJECT_PALETTE[sub?.colorKey || 'blue'];
                        return (
                          <div
                            key={task.id}
                            draggable
                            onDragStart={() => setDragTaskId(task.id)}
                            className="task-item group/item flex items-center gap-1.5 px-2 py-1 rounded-lg bg-zinc-100/90 dark:bg-white/5 border border-zinc-200/70 dark:border-white/5 text-[11px] cursor-grab active:cursor-grabbing"
                          >
                            <input
                              type="checkbox"
                              checked={task.completed}
                              onChange={() => toggleTask(task.id)}
                              className="fancy-checkbox !w-3.5 !h-3.5"
                            />
                            <span
                              className="w-1.5 h-1.5 rounded-full shrink-0"
                              style={{ backgroundColor: pal.hex }}
                            />
                            <span
                              className={`flex-1 truncate font-medium ${
                                task.completed ? 'line-through opacity-50' : ''
                              }`}
                            >
                              {task.title}
                            </span>
                            <button
                              type="button"
                              onClick={() => deleteTask(task.id)}
                              className="opacity-0 group-hover/item:opacity-100 text-zinc-400 hover:text-rose-500"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* WEEK VIEW */}
      {mode === 'week' && (
        <div className="glass-card rounded-3xl overflow-hidden border border-zinc-200/80 dark:border-white/10">
          {/* Header Row */}
          <div className="grid grid-cols-[72px_repeat(7,minmax(0,1fr))] border-b border-zinc-200/80 dark:border-white/10 bg-zinc-50/80 dark:bg-black/30">
            <div className="p-2.5 text-[10px] font-bold text-zinc-400 flex items-center justify-center">
              GMT+05:30
            </div>
            {weekDates.map((dt) => {
              const dStr = toDateStr(dt);
              const isToday = dStr === logicalToday;
              return (
                <div
                  key={dStr}
                  className={`p-2.5 text-center border-l border-zinc-200/60 dark:border-white/5 ${
                    isToday ? 'bg-brand-500/10' : ''
                  }`}
                >
                  <div className="text-[10px] font-bold uppercase text-zinc-400">
                    {dt.toLocaleDateString([], { weekday: 'short' })}
                  </div>
                  <div
                    className={`text-sm font-extrabold mt-0.5 ${
                      isToday ? 'text-brand-500' : ''
                    }`}
                  >
                    {dt.getDate()}
                  </div>
                </div>
              );
            })}
          </div>

          {/* All-day row */}
          <div className="grid grid-cols-[72px_repeat(7,minmax(0,1fr))] border-b border-zinc-200/80 dark:border-white/10">
            <div className="p-2 text-[10px] font-bold text-zinc-400 flex items-center justify-center">
              all-day
            </div>
            {weekDates.map((dt) => {
              const dStr = toDateStr(dt);
              const allDayTasks = data.tasks.filter(
                (t) => t.date === dStr && !t.timeSlot
              );
              return (
                <div
                  key={dStr}
                  onClick={() => openAddTaskModal(dStr)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.stopPropagation();
                    if (dragTaskId) {
                      updateTask(dragTaskId, { date: dStr, timeSlot: undefined });
                      setDragTaskId(null);
                    }
                  }}
                  className="p-1.5 min-h-[48px] border-l border-zinc-200/60 dark:border-white/5 cursor-pointer hover:bg-zinc-100/60 dark:hover:bg-white/5 space-y-1"
                >
                  {allDayTasks.length === 0 ? (
                    <div className="text-[9px] text-zinc-400/70 text-center py-2">
                      + add
                    </div>
                  ) : (
                    allDayTasks.map((t) => {
                      const sub = data.subjects.find((s) => s.id === t.subjectId);
                      const pal = SUBJECT_PALETTE[sub?.colorKey || 'blue'];
                      return (
                        <div
                          key={t.id}
                          onClick={(e) => e.stopPropagation()}
                          className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-zinc-200/70 dark:bg-white/10 text-[10px] font-semibold"
                        >
                          <input
                            type="checkbox"
                            checked={t.completed}
                            onChange={() => toggleTask(t.id)}
                            className="fancy-checkbox !w-3 !h-3"
                          />
                          <span
                            className="w-1.5 h-1.5 rounded-full shrink-0"
                            style={{ backgroundColor: pal.hex }}
                          />
                          <span className={`truncate ${t.completed ? 'line-through opacity-50' : ''}`}>
                            {t.title}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              );
            })}
          </div>

          {/* Hourly Time Grid */}
          <div className="relative max-h-[520px] overflow-y-auto">
            {/* Live Current Time Line */}
            <div
              className="absolute left-[72px] right-0 h-[2px] bg-brand-500 z-20 pointer-events-none"
              style={{ top: `${currentHourFraction * 44}px` }}
            >
              <span className="absolute -left-1.5 -top-1 w-2.5 h-2.5 rounded-full bg-brand-500" />
            </div>

            {Array.from({ length: 24 }, (_, hr) => {
              const hrLabel =
                hr === 0
                  ? '12 AM'
                  : hr < 12
                    ? `${hr} AM`
                    : hr === 12
                      ? '12 PM'
                      : `${hr - 12} PM`;
              const hrPrefix = `${String(hr).padStart(2, '0')}:`;

              return (
                <div
                  key={hr}
                  className="grid grid-cols-[72px_repeat(7,minmax(0,1fr))] h-[44px] border-b border-zinc-200/40 dark:border-white/5"
                >
                  <div className="px-2 text-[10px] font-bold text-zinc-400 flex items-start justify-end pt-1">
                    {hrLabel}
                  </div>
                  {weekDates.map((dt) => {
                    const dStr = toDateStr(dt);
                    const slotTasks = data.tasks.filter(
                      (t) => t.date === dStr && t.timeSlot?.startsWith(hrPrefix)
                    );
                    return (
                      <div
                        key={dStr}
                        onClick={() => openAddTaskModal(dStr)}
                        className="border-l border-zinc-200/40 dark:border-white/5 p-0.5 hover:bg-zinc-100/40 dark:hover:bg-white/5 cursor-pointer relative"
                      >
                        {slotTasks.map((t) => {
                          const sub = data.subjects.find((s) => s.id === t.subjectId);
                          const pal = SUBJECT_PALETTE[sub?.colorKey || 'blue'];
                          return (
                            <div
                              key={t.id}
                              onClick={(e) => e.stopPropagation()}
                              className="px-1.5 py-0.5 rounded text-[10px] font-bold text-white truncate flex items-center gap-1"
                              style={{ backgroundColor: pal.hex }}
                            >
                              <input
                                type="checkbox"
                                checked={t.completed}
                                onChange={() => toggleTask(t.id)}
                                className="fancy-checkbox !w-3 !h-3 !border-white/60"
                              />
                              <span className="truncate">{t.title}</span>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
