import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Inbox, Plus, Target as TargetIcon, Trash2, X } from 'lucide-react';
import { useChaos } from '../store/useChaosStore';
import { TargetColumn, TargetTimeframe } from '../types/chaosprep';

export const TargetsView: React.FC = () => {
  const { data, addTarget, moveTarget, deleteTarget } = useChaos();
  const [timeframe, setTimeframe] = useState<TargetTimeframe>('weekly');
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [modalTimeframe, setModalTimeframe] = useState<TargetTimeframe>('weekly');
  const [modalType, setModalType] = useState<'Standard' | 'Milestone'>('Standard');

  const filtered = useMemo(
    () => data.targets.filter((t) => t.timeframe === timeframe),
    [data.targets, timeframe]
  );

  const doneCount = filtered.filter((t) => t.column === 'done').length;
  const pct = filtered.length ? Math.round((doneCount / filtered.length) * 100) : 0;

  const columns: {
    id: TargetColumn;
    label: string;
    emptyText: string;
    dotColor: string;
  }[] = [
    { id: 'todo', label: 'To Do', emptyText: 'No To-Dos', dotColor: 'bg-zinc-400' },
    { id: 'inprogress', label: 'In Progress', emptyText: 'Nothing In Progress', dotColor: 'bg-brand-500' },
    { id: 'done', label: 'Done', emptyText: 'Nothing Done', dotColor: 'bg-emerald-500' },
  ];

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addTarget({
      title: title.trim(),
      timeframe: modalTimeframe,
      type: modalType,
      column: 'todo',
    });
    setTitle('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Header inside glass-card bar */}
      <div className="glass-card rounded-2xl px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <h1 className="text-lg font-black tracking-tight">Targets</h1>
          <div className="flex p-1 rounded-xl bg-zinc-100 dark:bg-[#0b0b0e] border border-zinc-200 dark:border-white/10 text-xs font-bold">
            <button
              type="button"
              onClick={() => setTimeframe('weekly')}
              className={`px-3.5 py-1.5 rounded-lg transition-colors ${
                timeframe === 'weekly'
                  ? 'bg-white dark:bg-white/10 text-brand-500 shadow-sm'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              Weekly
            </button>
            <button
              type="button"
              onClick={() => setTimeframe('longterm')}
              className={`px-3.5 py-1.5 rounded-lg transition-colors ${
                timeframe === 'longterm'
                  ? 'bg-white dark:bg-white/10 text-brand-500 shadow-sm'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              Long Term
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setModalTimeframe(timeframe);
            setModalOpen(true);
          }}
          className="px-4 py-2 rounded-xl text-xs font-extrabold bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 flex items-center gap-1.5 shadow-[0_0_20px_rgba(255,255,255,0.12)] hover:-translate-y-0.5 transition-all"
        >
          <Plus className="w-4 h-4" /> Add Target
        </button>
      </div>

      {/* Completion Progress Card */}
      <div className="glass-card rounded-3xl p-5 flex items-center justify-between">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-widest text-zinc-400">
            Completion Progress
          </div>
          <div className="text-4xl font-black mt-1 tracking-tight">{pct}%</div>
          <span className="inline-block text-[11px] text-zinc-400 font-bold mt-1.5 px-2.5 py-0.5 rounded-lg bg-zinc-100 dark:bg-white/[0.04] border border-zinc-200 dark:border-white/[0.06]">
            {doneCount}/{filtered.length} Completed
          </span>
        </div>
        <div className="relative w-16 h-16">
          <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
            <circle
              cx="32"
              cy="32"
              r="26"
              fill="none"
              stroke="currentColor"
              strokeWidth="6"
              className="text-zinc-200 dark:text-white/[0.06]"
            />
            <circle
              cx="32"
              cy="32"
              r="26"
              fill="none"
              stroke="rgb(var(--brand-500))"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={`${2 * Math.PI * 26}`}
              strokeDashoffset={`${2 * Math.PI * 26 * (1 - pct / 100)}`}
            />
          </svg>
        </div>
      </div>

      {/* 3 Kanban Sections with dashed inner dropzone */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {columns.map((col) => {
          const items = filtered.filter((t) => t.column === col.id);
          const headerColor =
            col.id === 'inprogress'
              ? 'text-amber-500'
              : col.id === 'done'
                ? 'text-emerald-500'
                : 'text-zinc-900 dark:text-white';
          return (
            <div key={col.id} className="glass-card rounded-3xl p-4 flex flex-col min-h-[260px]">
              <div className="flex items-center justify-between mb-3">
                <span className={`text-xs font-extrabold uppercase tracking-wider ${headerColor}`}>
                  {col.label}
                </span>
                <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-zinc-200/70 dark:bg-white/[0.06] border border-zinc-300/60 dark:border-white/[0.08]">
                  {items.length}
                </span>
              </div>

              {items.length === 0 ? (
                <div className="flex-1 rounded-2xl border border-dashed border-zinc-300 dark:border-white/[0.08] flex flex-col items-center justify-center gap-1.5 text-zinc-400">
                  <Inbox className="w-5 h-5 opacity-60" />
                  <span className="text-[10px] font-bold uppercase tracking-widest">
                    {col.emptyText}
                  </span>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-900/90 border border-zinc-200/70 dark:border-white/10 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-bold leading-snug">{item.title}</span>
                        <button
                          type="button"
                          onClick={() => deleteTarget(item.id)}
                          className="text-zinc-400 hover:text-rose-500 shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-brand-500/15 text-brand-500">
                          {item.type}
                        </span>
                        <div className="flex items-center gap-1">
                          {col.id !== 'todo' && (
                            <button
                              type="button"
                              onClick={() =>
                                moveTarget(item.id, col.id === 'done' ? 'inprogress' : 'todo')
                              }
                              className="p-1 rounded-lg bg-zinc-200/70 dark:bg-white/5 hover:bg-zinc-300 dark:hover:bg-white/10"
                              title="Move Left"
                            >
                              <ArrowLeft className="w-3 h-3" />
                            </button>
                          )}
                          {col.id !== 'done' && (
                            <button
                              type="button"
                              onClick={() =>
                                moveTarget(item.id, col.id === 'todo' ? 'inprogress' : 'done')
                              }
                              className="p-1 rounded-lg bg-zinc-200/70 dark:bg-white/5 hover:bg-zinc-300 dark:hover:bg-white/10"
                              title="Move Right"
                            >
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Add Target Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md rounded-[2rem] bg-white dark:bg-[#141417] border border-zinc-200 dark:border-white/10 p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">Add Target</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-1.5">
                Target Description
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Finish Electrostatics + 120 PYQs"
                className="w-full px-4 py-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs font-medium focus:outline-none focus:border-brand-500"
                autoFocus
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-1.5">
                  Timeframe
                </label>
                <select
                  value={modalTimeframe}
                  onChange={(e) => setModalTimeframe(e.target.value as TargetTimeframe)}
                  className="w-full px-3 py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs font-bold"
                >
                  <option value="weekly">Weekly</option>
                  <option value="longterm">Long Term</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-1.5">
                  Type
                </label>
                <select
                  value={modalType}
                  onChange={(e) => setModalType(e.target.value as 'Standard' | 'Milestone')}
                  className="w-full px-3 py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs font-bold"
                >
                  <option value="Standard">Standard</option>
                  <option value="Milestone">Milestone</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-zinc-500"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl text-xs font-bold bg-brand-500 text-white hover:bg-brand-600"
              >
                Create Target
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
