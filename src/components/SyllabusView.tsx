import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  ExternalLink,
  LayoutGrid,
  Minus,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Table2,
  Trash2,
  X,
} from 'lucide-react';
import { useChaos } from '../store/useChaosStore';
import { SUBJECT_PALETTE } from '../data/syllabus';
import { ChapterPriority, ChapterStatus, ChapterTrackerField } from '../types/chaosprep';
import { uid } from '../utils/helpers';

const PRIORITY_BADGE: Record<ChapterPriority, string> = {
  A: 'bg-rose-500/15 text-rose-500 border-rose-500/30',
  B: 'bg-amber-500/15 text-amber-500 border-amber-500/30',
  C: 'bg-blue-500/15 text-blue-500 border-blue-500/30',
  D: 'bg-zinc-500/15 text-zinc-400 border-zinc-500/30',
};

const STATUS_BADGE: Record<ChapterStatus, { label: string; cls: string }> = {
  todo: { label: 'To Do', cls: 'bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400' },
  doing: { label: 'Doing', cls: 'bg-amber-500/15 text-amber-500' },
  done: { label: 'Done', cls: 'bg-emerald-500/15 text-emerald-500' },
  mastered: { label: 'Mastered', cls: 'bg-brand-500/15 text-brand-500' },
};

export const SyllabusView: React.FC = () => {
  const {
    data,
    updateChapterProgress,
    addChapter,
    addSubject,
    resetSyllabusProgress,
    setTrackerFields,
  } = useChaos();

  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ChapterStatus>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | ChapterPriority>('all');
  const [orderMode, setOrderMode] = useState<'default' | 'priority'>('default');
  const [search, setSearch] = useState('');
  const [expandedUnits, setExpandedUnits] = useState<Record<string, boolean>>({});
  const [expandedChapters, setExpandedChapters] = useState<Record<string, boolean>>({});
  const [moduleExMode, setModuleExMode] = useState<Record<string, 'ex1' | 'ex2'>>({});
  const [newTopicInputs, setNewTopicInputs] = useState<Record<string, string>>({});

  // Modals
  const [addChapterOpen, setAddChapterOpen] = useState(false);
  const [newChName, setNewChName] = useState('');
  const [newChUnit, setNewChUnit] = useState('Custom');
  const [newChSubj, setNewChSubj] = useState('sub_physics');
  const [newChPri, setNewChPri] = useState<ChapterPriority>('B');

  const [addSubjectOpen, setAddSubjectOpen] = useState(false);
  const [newSubjName, setNewSubjName] = useState('');
  const [newSubjShort, setNewSubjShort] = useState('');

  const [resourceChapterId, setResourceChapterId] = useState<string | null>(null);
  const [resTitle, setResTitle] = useState('');
  const [resType, setResType] = useState<'Video' | 'PDF' | 'Notes' | 'Link'>('Video');
  const [resUrl, setResUrl] = useState('');

  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [customTab, setCustomTab] = useState<'fields' | 'bulk' | 'restore'>('fields');
  const [newFieldLabel, setNewFieldLabel] = useState('');
  const [newFieldKind, setNewFieldKind] = useState<ChapterTrackerField['kind']>('counter');
  const [bulkText, setBulkText] = useState('');
  const [bulkSubj, setBulkSubj] = useState('sub_physics');

  const studySubjects = useMemo(
    () => data.subjects.filter((s) => s.id !== 'MockTest'),
    [data.subjects]
  );

  const visibleChapters = useMemo(
    () => data.chapters.filter((ch) => !data.chapterProgress[ch.id]?.hidden),
    [data.chapters, data.chapterProgress]
  );

  const counts = useMemo(() => {
    let mastered = 0;
    let done = 0;
    let doing = 0;
    let todo = 0;
    for (const ch of visibleChapters) {
      const st = data.chapterProgress[ch.id]?.status || 'todo';
      if (st === 'mastered') mastered++;
      else if (st === 'done') done++;
      else if (st === 'doing') doing++;
      else todo++;
    }
    const completed = mastered + done;
    const pct = visibleChapters.length ? Math.round((completed / visibleChapters.length) * 100) : 0;
    return { mastered, done, doing, todo, completed, total: visibleChapters.length, pct };
  }, [visibleChapters, data.chapterProgress]);

  const filteredChapters = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = visibleChapters.filter((ch) => {
      const prog = data.chapterProgress[ch.id];
      const st = prog?.status || 'todo';
      const pri = prog?.priority || ch.priority;
      if (subjectFilter !== 'all' && ch.subjectId !== subjectFilter) return false;
      if (statusFilter !== 'all' && st !== statusFilter) return false;
      if (priorityFilter !== 'all' && pri !== priorityFilter) return false;
      if (q) {
        const subjName = data.subjects.find((s) => s.id === ch.subjectId)?.name.toLowerCase() || '';
        if (
          !ch.name.toLowerCase().includes(q) &&
          !ch.unitName.toLowerCase().includes(q) &&
          !subjName.includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
    if (orderMode === 'priority') {
      const rank: Record<ChapterPriority, number> = { A: 0, B: 1, C: 2, D: 3 };
      return [...list].sort(
        (a, b) =>
          rank[data.chapterProgress[a.id]?.priority || a.priority] -
          rank[data.chapterProgress[b.id]?.priority || b.priority]
      );
    }
    return list;
  }, [visibleChapters, data.chapterProgress, data.subjects, subjectFilter, statusFilter, priorityFilter, search, orderMode]);

  const enabledFields = data.trackerFields.filter((f) => f.enabled);

  const toggleAllUnits = () => {
    const anyOpen = Object.values(expandedUnits).some(Boolean);
    if (anyOpen) {
      setExpandedUnits({});
    } else {
      const next: Record<string, boolean> = {};
      filteredChapters.forEach((c) => {
        next[`${c.subjectId}::${c.unitName}`] = true;
      });
      setExpandedUnits(next);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-extrabold tracking-tight">Syllabus Tracker</h1>
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-brand-500/15 text-brand-500">
              {counts.completed} / {counts.total} Done · {counts.pct}%
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex p-1 rounded-xl glass-card text-xs font-bold">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 ${
                viewMode === 'cards' ? 'bg-brand-500 text-white' : 'text-zinc-500'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" /> Cards
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 ${
                viewMode === 'table' ? 'bg-brand-500 text-white' : 'text-zinc-500'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" /> Table Matrix
            </button>
          </div>

          <button
            type="button"
            onClick={() => setAddChapterOpen(true)}
            className="px-3 py-2 rounded-xl text-xs font-bold glass-card hover:border-brand-500/40 flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Add Chapter
          </button>
          <button
            type="button"
            onClick={() => setAddSubjectOpen(true)}
            className="px-3 py-2 rounded-xl text-xs font-bold glass-card hover:border-brand-500/40"
          >
            Add Subject
          </button>
          <button
            type="button"
            onClick={() => setCustomizeOpen(true)}
            className="px-3 py-2 rounded-xl text-xs font-bold glass-card hover:border-brand-500/40 flex items-center gap-1"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" /> Customize
          </button>
          <button
            type="button"
            onClick={() => {
              if (window.confirm('Reset all syllabus progress back to 0%?')) {
                resetSyllabusProgress();
              }
            }}
            className="px-3 py-2 rounded-xl text-xs font-bold text-rose-500 glass-card hover:border-rose-500/40 flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        </div>
      </div>

      {/* Coverage Strip + Status Buckets + Subject Progress Cards (ChaosPrep exact layout) */}
      <div className="glass-card rounded-3xl p-5 space-y-4">
        <div className="flex items-end justify-between gap-3">
          <div className="flex items-baseline gap-2.5">
            <span className="text-4xl font-black tracking-tight">{counts.pct}%</span>
            <span className="text-[11px] font-bold uppercase tracking-widest text-zinc-400">
              Overall Covered
            </span>
          </div>
          <span className="text-xs font-bold text-zinc-500">
            {counts.completed}/{counts.total} Chapters
          </span>
        </div>

        {/* Multi-color segmented progress bar (emerald done + amber doing) */}
        <div className="h-2.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden flex">
          <div
            className="h-full bg-emerald-500 transition-all duration-300"
            style={{
              width: `${counts.total ? (counts.completed / counts.total) * 100 : 0}%`,
            }}
          />
          <div
            className="h-full bg-amber-400 transition-all duration-300"
            style={{
              width: `${counts.total ? (counts.doing / counts.total) * 100 : 0}%`,
            }}
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
          {(
            [
              ['mastered', counts.mastered, 'Mastered', 'text-rose-500'],
              ['done', counts.done, 'Done', 'text-emerald-500'],
              ['doing', counts.doing, 'Doing', 'text-amber-500'],
              ['todo', counts.todo, 'To Do', 'text-zinc-600 dark:text-zinc-300'],
            ] as [ChapterStatus, number, string, string][]
          ).map(([st, num, label, numCls]) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter((cur) => (cur === st ? 'all' : st))}
              className={`p-3 rounded-2xl border bg-zinc-50 dark:bg-zinc-900/70 transition-all hover:-translate-y-0.5 ${
                statusFilter === st
                  ? 'border-brand-500 ring-1 ring-brand-500'
                  : 'border-zinc-200/80 dark:border-white/10'
              }`}
            >
              <div className={`text-sm font-black ${numCls}`}>{num}</div>
              <div className="text-[11px] font-semibold text-zinc-400">{label}</div>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {studySubjects.map((sub) => {
            const subChaps = visibleChapters.filter((c) => c.subjectId === sub.id);
            const subDone = subChaps.filter((c) => {
              const st = data.chapterProgress[c.id]?.status;
              return st === 'done' || st === 'mastered';
            }).length;
            const subDoing = subChaps.filter(
              (c) => data.chapterProgress[c.id]?.status === 'doing'
            ).length;
            const subPct = subChaps.length ? Math.round((subDone / subChaps.length) * 100) : 0;
            const pal = SUBJECT_PALETTE[sub.colorKey] || SUBJECT_PALETTE.blue;
            return (
              <button
                key={sub.id}
                type="button"
                onClick={() => setSubjectFilter((cur) => (cur === sub.id ? 'all' : sub.id))}
                className={`p-3.5 rounded-2xl text-left border transition-all hover:-translate-y-0.5 ${
                  subjectFilter === sub.id
                    ? 'border-brand-500 bg-brand-500/5'
                    : 'bg-zinc-50 dark:bg-zinc-900/70 border-zinc-200/80 dark:border-white/10'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-extrabold">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: pal.hex }} />
                    {sub.name}
                  </span>
                  <span className="text-brand-500">{subPct}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 mt-2 overflow-hidden flex">
                  <div
                    className="h-full bg-emerald-500 transition-all duration-300"
                    style={{
                      width: `${subChaps.length ? (subDone / subChaps.length) * 100 : 0}%`,
                    }}
                  />
                  <div
                    className="h-full bg-amber-400 transition-all duration-300"
                    style={{
                      width: `${subChaps.length ? (subDoing / subChaps.length) * 100 : 0}%`,
                    }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-zinc-400 mt-2 font-semibold">
                  <span>{subDone}/{subChaps.length} done</span>
                  <span>{subDoing} doing</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filter Toolbar inside glass-card */}
      <div className="glass-card rounded-3xl p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSubjectFilter('all')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all ${
              subjectFilter === 'all'
                ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-900'
                : 'bg-zinc-100 dark:bg-white/5 text-zinc-500'
            }`}
          >
            All Subjects{' '}
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-white/20">
              {visibleChapters.length}
            </span>
          </button>
          {studySubjects.map((sub) => {
            const subChaps = visibleChapters.filter((c) => c.subjectId === sub.id);
            const subDone = subChaps.filter((c) => {
              const st = data.chapterProgress[c.id]?.status;
              return st === 'done' || st === 'mastered';
            }).length;
            const subPct = subChaps.length ? Math.round((subDone / subChaps.length) * 100) : 0;
            const pal = SUBJECT_PALETTE[sub.colorKey] || SUBJECT_PALETTE.blue;
            return (
              <button
                key={sub.id}
                type="button"
                onClick={() => setSubjectFilter(sub.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 border transition-all ${
                  subjectFilter === sub.id
                    ? 'bg-brand-500 text-white border-brand-500'
                    : 'bg-zinc-50 dark:bg-white/5 border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-300'
                }`}
              >
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: pal.hex }} />
                {sub.name} <span className="opacity-65">{subPct}%</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setOrderMode((o) => (o === 'default' ? 'priority' : 'default'))}
            className="ml-auto px-3 py-1.5 rounded-xl text-xs font-bold bg-zinc-50 dark:bg-white/5 border border-zinc-200 dark:border-white/10"
          >
            Order: {orderMode === 'default' ? 'Default' : 'Priority'}
          </button>
          {viewMode === 'cards' && (
            <button
              type="button"
              onClick={toggleAllUnits}
              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-zinc-50 dark:bg-white/5 border border-zinc-200 dark:border-white/10"
            >
              Expand / Collapse
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex-1 min-w-[200px] relative">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search chapters, units, or subjects..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-zinc-50 dark:bg-white/5 border border-zinc-200 dark:border-white/10 text-xs focus:outline-none focus:border-brand-500"
            />
          </div>

          <div className="flex items-center gap-1 px-2 py-1 rounded-xl bg-zinc-50 dark:bg-white/5 border border-zinc-200 dark:border-white/10">
            <span className="text-[10px] font-bold uppercase text-zinc-400 mr-1">Priority</span>
            {(['all', 'A', 'B', 'C', 'D'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPriorityFilter(p)}
                className={`px-2 py-0.5 rounded-lg text-[11px] font-bold ${
                  priorityFilter === p
                    ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-900'
                    : 'text-zinc-500'
                }`}
              >
                {p === 'all' ? 'All' : `P-${p}`}
              </button>
            ))}
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            className="px-3 py-1.5 rounded-xl bg-zinc-50 dark:bg-white/5 border border-zinc-200 dark:border-white/10 text-xs font-bold"
          >
            <option value="all">All Statuses</option>
            <option value="todo">Status: To Do</option>
            <option value="doing">Status: Doing</option>
            <option value="done">Status: Done</option>
            <option value="mastered">Status: Mastered</option>
          </select>
        </div>
      </div>

      {/* CARDS VIEW */}
      {viewMode === 'cards' ? (
        <div className="space-y-4">
          {studySubjects
            .filter((s) => subjectFilter === 'all' || s.id === subjectFilter)
            .map((sub) => {
              const subList = filteredChapters.filter((c) => c.subjectId === sub.id);
              if (subList.length === 0) return null;
              const unitNames = Array.from(new Set(subList.map((c) => c.unitName)));
              const pal = SUBJECT_PALETTE[sub.colorKey] || SUBJECT_PALETTE.blue;

              return (
                <div key={sub.id} className="glass-card rounded-3xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: pal.hex }} />
                      <h2 className="text-base font-extrabold">{sub.name}</h2>
                      <span className="text-xs text-zinc-500 font-bold">({subList.length})</span>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {unitNames.map((unitName) => {
                      const unitKey = `${sub.id}::${unitName}`;
                      const unitChaps = subList.filter((c) => c.unitName === unitName);
                      const unitDone = unitChaps.filter((c) => {
                        const st = data.chapterProgress[c.id]?.status;
                        return st === 'done' || st === 'mastered';
                      }).length;
                      const unitPct = unitChaps.length
                        ? Math.round((unitDone / unitChaps.length) * 100)
                        : 0;
                      const isUnitOpen = expandedUnits[unitKey] ?? true;

                      return (
                        <div
                          key={unitKey}
                          className="rounded-2xl bg-zinc-100/60 dark:bg-zinc-900/60 border border-zinc-200/60 dark:border-white/5 overflow-hidden"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedUnits((u) => ({ ...u, [unitKey]: !isUnitOpen }))
                            }
                            className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-zinc-200/40 dark:hover:bg-white/5"
                          >
                            <div className="flex items-center gap-2">
                              {isUnitOpen ? (
                                <ChevronDown className="w-4 h-4 text-zinc-400" />
                              ) : (
                                <ChevronRight className="w-4 h-4 text-zinc-400" />
                              )}
                              <span className="text-xs font-extrabold">{unitName}</span>
                              <span className="text-[11px] text-zinc-500">
                                · {unitChaps.length} chapters · {unitPct}%
                              </span>
                            </div>
                          </button>

                          {isUnitOpen && (
                            <div className="px-3 pb-3 space-y-2">
                              {unitChaps.map((ch) => {
                                const prog = data.chapterProgress[ch.id]!;
                                const isChOpen = !!expandedChapters[ch.id];
                                const stInfo = STATUS_BADGE[prog.status];
                                const doneTopics = (prog?.topics || []).filter((t) => t.done).length;
                                const topicPct = (prog?.topics?.length || 0)
                                  ? Math.round((doneTopics / prog.topics.length) * 100)
                                  : 0;
                                const lecPct = prog?.targets?.lec
                                  ? Math.min(1, (prog?.counts?.lec || 0) / prog.targets.lec)
                                  : null;
                                const modDone = (prog?.counts?.dpp || 0) + (prog?.counts?.ex2 || 0);
                                const modTgt = (prog?.targets?.dpp || 0) + (prog?.targets?.ex2 || 0);
                                const modPct = modTgt > 0 ? Math.min(1, modDone / modTgt) : null;
                                const pyqDone = prog?.counts?.pyqs ?? prog?.counts?.pyq ?? 0;
                                const pyqTgt = prog?.targets?.pyqs ?? prog?.targets?.pyq;
                                const pyqPct = pyqTgt
                                  ? Math.min(1, pyqDone / pyqTgt)
                                  : null;
                                let wSum = 0;
                                let wTotal = 0;
                                if (pyqPct !== null) { wSum += pyqPct * 60; wTotal += 60; }
                                if (modPct !== null) { wSum += modPct * 20; wTotal += 20; }
                                if (lecPct !== null) { wSum += lecPct * 10; wTotal += 10; }
                                if ((prog?.topics?.length || 0) > 0) { wSum += (topicPct / 100) * 10; wTotal += 10; }
                                const chapterPct = wTotal > 0 ? Math.round((wSum / wTotal) * 100) : topicPct;

                                return (
                                  <div
                                    key={ch.id}
                                    className="rounded-xl bg-white dark:bg-[#141417] border border-zinc-200/80 dark:border-white/5 overflow-hidden"
                                  >
                                    <div
                                      onClick={() =>
                                        setExpandedChapters((e) => ({
                                          ...e,
                                          [ch.id]: !isChOpen,
                                        }))
                                      }
                                      className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 cursor-pointer hover:bg-zinc-50 dark:hover:bg-white/[0.02]"
                                    >
                                      <div className="flex items-center gap-2.5 min-w-0">
                                        <span
                                          className={`text-[10px] font-black px-2 py-0.5 rounded-md border ${
                                            PRIORITY_BADGE[prog.priority]
                                          }`}
                                        >
                                          P-{prog.priority}
                                        </span>
                                        <span className="text-xs font-bold truncate">
                                          {ch.name}
                                        </span>
                                      </div>

                                      <div className="flex items-center gap-2 text-[11px] font-bold">
                                        <span className="text-zinc-400 hidden sm:inline">
                                          LEC {prog?.counts?.lec || 0}/{prog?.targets?.lec || '-'} · MOD{' '}
                                          {modDone}/{modTgt || '-'} · PYQ{' '}
                                          {pyqDone}/{pyqTgt || '-'} ·{' '}
                                          <strong className="text-emerald-600 dark:text-emerald-400">
                                            {chapterPct}%
                                          </strong>
                                        </span>
                                        <span className={`px-2 py-0.5 rounded-md ${stInfo.cls}`}>
                                          {stInfo.label}
                                        </span>
                                      </div>
                                    </div>

                                    {isChOpen && (
                                      <div className="px-4 pb-4 pt-2 border-t border-zinc-200/60 dark:border-white/5 space-y-4">
                                        {/* Status & Priority Controls */}
                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                          <div className="flex items-center gap-1.5">
                                            <span className="text-[10px] font-bold uppercase text-zinc-400 mr-1">
                                              Status:
                                            </span>
                                            {(['todo', 'doing', 'done', 'mastered'] as ChapterStatus[]).map(
                                              (st) => (
                                                <button
                                                  key={st}
                                                  type="button"
                                                  onClick={() =>
                                                    updateChapterProgress(ch.id, (p) => ({
                                                      ...p,
                                                      status: st,
                                                    }))
                                                  }
                                                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                                                    prog.status === st
                                                      ? 'bg-brand-500 text-white'
                                                      : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-500'
                                                  }`}
                                                >
                                                  {STATUS_BADGE[st].label}
                                                </button>
                                              )
                                            )}
                                          </div>

                                          <div className="flex items-center gap-1">
                                            <span className="text-[10px] font-bold uppercase text-zinc-400 mr-1">
                                              Priority:
                                            </span>
                                            {(['A', 'B', 'C', 'D'] as ChapterPriority[]).map((pri) => (
                                              <button
                                                key={pri}
                                                type="button"
                                                onClick={() =>
                                                  updateChapterProgress(ch.id, (p) => ({
                                                    ...p,
                                                    priority: pri,
                                                  }))
                                                }
                                                className={`w-6 h-6 rounded-lg text-[11px] font-black border ${
                                                  prog.priority === pri
                                                    ? PRIORITY_BADGE[pri]
                                                    : 'border-transparent bg-zinc-100 dark:bg-zinc-900 text-zinc-500'
                                                }`}
                                              >
                                                {pri}
                                              </button>
                                            ))}
                                          </div>
                                        </div>

                                        {/* Tracker Fields (LEC, DPP, REV, PYQ, Custom) */}
                                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                          {enabledFields.map((field) => {
                                            const isPyqField =
                                              field.id === 'pyqs' ||
                                              field.id === 'pyq' ||
                                              field.label.toLowerCase().includes('pyq');
                                            if (field.kind === 'checkbox' && !isPyqField) {
                                              const checked = !!prog.checks[field.id];
                                              return (
                                                <button
                                                  key={field.id}
                                                  type="button"
                                                  onClick={() =>
                                                    updateChapterProgress(ch.id, (p) => ({
                                                      ...p,
                                                      checks: {
                                                        ...p.checks,
                                                        [field.id]: !checked,
                                                      },
                                                    }))
                                                  }
                                                  className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-between ${
                                                    checked
                                                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-500'
                                                      : 'bg-zinc-100 dark:bg-zinc-900 border-transparent text-zinc-500'
                                                  }`}
                                                >
                                                  <span>{field.label}</span>
                                                  <span>{checked ? '✓' : '○'}</span>
                                                </button>
                                              );
                                            }
                                            const isModuleField = field.id === 'dpp';
                                            const activeEx = isModuleField ? (moduleExMode[ch.id] || 'ex1') : 'ex1';
                                            const activeKey = isModuleField && activeEx === 'ex2' ? 'ex2' : field.id;
                                            const displayLabel = isModuleField
                                              ? `Module · ${activeEx === 'ex2' ? 'Ex 2' : 'Ex 1'}`
                                              : field.label;
                                            const isTargetCounter =
                                              field.kind === 'target-counter' || isPyqField;
                                            const val = prog?.counts?.[activeKey] || 0;
                                            const tgt = prog?.targets?.[activeKey];
                                            return (
                                              <div
                                                key={field.id}
                                                className="p-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 space-y-1.5"
                                              >
                                                <div className="flex items-center justify-between text-[10px] font-bold text-zinc-400 gap-1">
                                                  {isModuleField ? (
                                                    <button
                                                      type="button"
                                                      onClick={() =>
                                                        setModuleExMode((m) => ({
                                                          ...m,
                                                          [ch.id]: activeEx === 'ex1' ? 'ex2' : 'ex1',
                                                        }))
                                                      }
                                                      title="Switch between Exercise 1 and Exercise 2"
                                                      className="flex items-center gap-1 text-zinc-700 dark:text-zinc-200 hover:text-brand-500 font-extrabold"
                                                    >
                                                      <span>{displayLabel}</span>
                                                      <span className="text-brand-500">⇄</span>
                                                    </button>
                                                  ) : (
                                                    <span>{displayLabel}</span>
                                                  )}
                                                  {isTargetCounter && (
                                                    <button
                                                      type="button"
                                                      onClick={() => {
                                                        const t = window.prompt(
                                                          `Set ${displayLabel} target:`,
                                                          String(tgt || 8)
                                                        );
                                                        if (t !== null && !Number.isNaN(Number(t))) {
                                                          updateChapterProgress(ch.id, (p) => ({
                                                            ...p,
                                                            targets: {
                                                              ...p.targets,
                                                              [activeKey]: Math.max(0, Number(t)),
                                                            },
                                                          }));
                                                        }
                                                      }}
                                                      className="text-brand-500 hover:underline"
                                                    >
                                                      {tgt ? `Tgt: ${tgt}` : 'Set Target'}
                                                    </button>
                                                  )}
                                                </div>
                                                <div className="flex items-center justify-between">
                                                  <button
                                                    type="button"
                                                    onClick={() =>
                                                      updateChapterProgress(ch.id, (p) => ({
                                                        ...p,
                                                        counts: {
                                                          ...p.counts,
                                                          [field.id]: Math.max(0, val - 1),
                                                        },
                                                      }))
                                                    }
                                                    className="p-1 rounded bg-white dark:bg-zinc-800"
                                                  >
                                                    <Minus className="w-3 h-3" />
                                                  </button>
                                                  <span className="text-xs font-black">
                                                    {val}
                                                    {field.kind === 'target-counter'
                                                      ? ` / ${tgt ?? '-'}`
                                                      : ''}
                                                  </span>
                                                  <button
                                                    type="button"
                                                    disabled={Boolean(tgt && val >= tgt)}
                                                    onClick={() =>
                                                      updateChapterProgress(ch.id, (p) => ({
                                                        ...p,
                                                        counts: {
                                                          ...p.counts,
                                                          [activeKey]: tgt ? Math.min(tgt, val + 1) : val + 1,
                                                        },
                                                      }))
                                                    }
                                                    className="p-1 rounded bg-white dark:bg-zinc-800 disabled:opacity-35"
                                                  >
                                                    <Plus className="w-3 h-3" />
                                                  </button>
                                                </div>
                                                {tgt && tgt > 0 && (
                                                  <div className="space-y-1.5 pt-1">
                                                    <div className="h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                                                      <div
                                                        className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                                                        style={{
                                                          width: `${Math.min(100, Math.round((val / tgt) * 100))}%`,
                                                        }}
                                                      />
                                                    </div>
                                                    {tgt <= 24 && (
                                                      <div className="flex flex-wrap gap-1">
                                                        {Array.from({ length: tgt }).map((_, idx) => {
                                                          const done = idx < val;
                                                          return (
                                                            <button
                                                              key={idx}
                                                              type="button"
                                                              onClick={() =>
                                                                updateChapterProgress(ch.id, (p) => ({
                                                                  ...p,
                                                                  counts: {
                                                                    ...p.counts,
                                                                    [activeKey]:
                                                                      val === idx + 1 ? idx : idx + 1,
                                                                  },
                                                                }))
                                                              }
                                                              title={`${field.label} ${idx + 1}`}
                                                              className={`w-4 h-4 rounded-[5px] border transition-all ${
                                                                done
                                                                  ? 'bg-emerald-500 border-emerald-600 shadow-sm'
                                                                  : 'bg-white dark:bg-zinc-800 border-zinc-300 dark:border-zinc-700 hover:border-emerald-400'
                                                              }`}
                                                            />
                                                          );
                                                        })}
                                                      </div>
                                                    )}
                                                  </div>
                                                )}
                                              </div>
                                            );
                                          })}
                                        </div>

                                        {/* Resources & Topics Checklist */}
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                          {/* Topics Checklist */}
                                          <div className="p-3 rounded-2xl bg-zinc-100/70 dark:bg-zinc-900/70 space-y-2">
                                            <div className="flex items-center justify-between text-xs font-bold">
                                              <span>Topics Checklist ({topicPct}%)</span>
                                            </div>
                                            <div className="space-y-1.5">
                                              {prog.topics.map((tp) => (
                                                <div
                                                  key={tp.id}
                                                  className="flex items-center justify-between gap-2 text-xs"
                                                >
                                                  <label className="flex items-center gap-2 cursor-pointer min-w-0">
                                                    <input
                                                      type="checkbox"
                                                      checked={tp.done}
                                                      onChange={() =>
                                                        updateChapterProgress(ch.id, (p) => ({
                                                          ...p,
                                                          topics: p.topics.map((x) =>
                                                            x.id === tp.id
                                                              ? { ...x, done: !x.done }
                                                              : x
                                                          ),
                                                        }))
                                                      }
                                                      className="fancy-checkbox !w-3.5 !h-3.5"
                                                    />
                                                    <span
                                                      className={`truncate ${
                                                        tp.done ? 'line-through opacity-50' : ''
                                                      }`}
                                                    >
                                                      {tp.title}
                                                    </span>
                                                  </label>
                                                  <button
                                                    type="button"
                                                    onClick={() =>
                                                      updateChapterProgress(ch.id, (p) => ({
                                                        ...p,
                                                        topics: p.topics.filter((x) => x.id !== tp.id),
                                                      }))
                                                    }
                                                    className="text-zinc-400 hover:text-rose-500"
                                                  >
                                                    <Trash2 className="w-3 h-3" />
                                                  </button>
                                                </div>
                                              ))}
                                            </div>
                                            <div className="flex gap-1.5 pt-1">
                                              <input
                                                type="text"
                                                value={newTopicInputs[ch.id] || ''}
                                                onChange={(e) =>
                                                  setNewTopicInputs((m) => ({
                                                    ...m,
                                                    [ch.id]: e.target.value,
                                                  }))
                                                }
                                                placeholder="Add topic..."
                                                className="flex-1 px-2.5 py-1 rounded-lg bg-white dark:bg-zinc-800 text-xs"
                                              />
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  const txt = (newTopicInputs[ch.id] || '').trim();
                                                  if (!txt) return;
                                                  updateChapterProgress(ch.id, (p) => ({
                                                    ...p,
                                                    topics: [
                                                      ...p.topics,
                                                      { id: uid('tp'), title: txt, done: false },
                                                    ],
                                                  }));
                                                  setNewTopicInputs((m) => ({ ...m, [ch.id]: '' }));
                                                }}
                                                className="px-2.5 py-1 rounded-lg bg-brand-500 text-white text-[11px] font-bold"
                                              >
                                                + Add Topic
                                              </button>
                                            </div>
                                          </div>

                                          {/* My Resources & Checklist */}
                                          <div className="p-3 rounded-2xl bg-zinc-100/70 dark:bg-zinc-900/70 space-y-2">
                                            <div className="flex items-center justify-between text-xs font-bold">
                                              <span>My Resources &amp; Checklist</span>
                                              <button
                                                type="button"
                                                onClick={() => setResourceChapterId(ch.id)}
                                                className="text-[11px] text-brand-500 hover:underline"
                                              >
                                                + Add
                                              </button>
                                            </div>
                                            {!prog?.resources || prog.resources.length === 0 ? (
                                              <div className="text-[11px] text-zinc-400 py-2">
                                                No resources linked yet.
                                              </div>
                                            ) : (
                                              <div className="space-y-1.5">
                                                {prog.resources.map((res) => (
                                                  <div
                                                    key={res.id}
                                                    className="flex items-center justify-between gap-2 text-xs p-2 rounded-lg bg-white dark:bg-zinc-800"
                                                  >
                                                    <a
                                                      href={res.url}
                                                      target="_blank"
                                                      rel="noreferrer"
                                                      className="flex items-center gap-1.5 font-semibold text-brand-500 hover:underline truncate"
                                                    >
                                                      <ExternalLink className="w-3 h-3 shrink-0" />
                                                      [{res.type}] {res.title}
                                                    </a>
                                                    <button
                                                      type="button"
                                                      onClick={() =>
                                                        updateChapterProgress(ch.id, (p) => ({
                                                          ...p,
                                                          resources: p.resources.filter(
                                                            (r) => r.id !== res.id
                                                          ),
                                                        }))
                                                      }
                                                      className="text-zinc-400 hover:text-rose-500"
                                                    >
                                                      <Trash2 className="w-3 h-3" />
                                                    </button>
                                                  </div>
                                                ))}
                                              </div>
                                            )}
                                          </div>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
        </div>
      ) : (
        /* TABLE MATRIX VIEW */
        <div className="glass-card rounded-3xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-200 dark:border-white/10 text-[10px] font-extrabold uppercase tracking-wider text-zinc-400">
              <tr>
                <th className="px-4 py-3">Chapter</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Status</th>
                {enabledFields.map((f) => (
                  <th key={f.id} className="px-4 py-3">
                    {f.short}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200/60 dark:divide-white/5">
              {filteredChapters.map((ch) => {
                const prog = data.chapterProgress[ch.id]!;
                return (
                  <tr key={ch.id} className="hover:bg-zinc-100/50 dark:hover:bg-white/[0.02]">
                    <td className="px-4 py-2.5">
                      <div className="font-bold">{ch.name}</div>
                      <div className="text-[10px] text-zinc-400">{ch.unitName}</div>
                    </td>
                    <td className="px-4 py-2.5">
                      <select
                        value={prog.priority}
                        onChange={(e) =>
                          updateChapterProgress(ch.id, (p) => ({
                            ...p,
                            priority: e.target.value as ChapterPriority,
                          }))
                        }
                        className="px-2 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-900 font-bold text-[11px]"
                      >
                        {(['A', 'B', 'C', 'D'] as ChapterPriority[]).map((p) => (
                          <option key={p} value={p}>
                            P-{p}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-2.5">
                      <select
                        value={prog.status}
                        onChange={(e) =>
                          updateChapterProgress(ch.id, (p) => ({
                            ...p,
                            status: e.target.value as ChapterStatus,
                          }))
                        }
                        className="px-2 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-900 font-bold text-[11px]"
                      >
                        <option value="todo">To Do</option>
                        <option value="doing">Doing</option>
                        <option value="done">Done</option>
                        <option value="mastered">Mastered</option>
                      </select>
                    </td>
                    {enabledFields.map((f) => {
                      if (f.kind === 'checkbox') {
                        return (
                          <td key={f.id} className="px-4 py-2.5">
                            <input
                              type="checkbox"
                              checked={!!prog.checks[f.id]}
                              onChange={(e) =>
                                updateChapterProgress(ch.id, (p) => ({
                                  ...p,
                                  checks: { ...p.checks, [f.id]: e.target.checked },
                                }))
                              }
                              className="fancy-checkbox"
                            />
                          </td>
                        );
                      }
                      const val = prog?.counts?.[f.id] || 0;
                      return (
                        <td key={f.id} className="px-4 py-2.5">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                updateChapterProgress(ch.id, (p) => ({
                                  ...p,
                                  counts: { ...p.counts, [f.id]: Math.max(0, val - 1) },
                                }))
                              }
                              className="px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800"
                            >
                              -
                            </button>
                            <span className="font-bold w-6 text-center">{val}</span>
                            <button
                              type="button"
                              onClick={() =>
                                updateChapterProgress(ch.id, (p) => ({
                                  ...p,
                                  counts: { ...p.counts, [f.id]: val + 1 },
                                }))
                              }
                              className="px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800"
                            >
                              +
                            </button>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Add Chapter Modal */}
      {addChapterOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-[2rem] bg-white dark:bg-[#141417] border border-zinc-200 dark:border-white/10 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">Add Chapter</h3>
              <button type="button" onClick={() => setAddChapterOpen(false)}>
                <X className="w-4 h-4 text-zinc-400" />
              </button>
            </div>
            <input
              type="text"
              value={newChName}
              onChange={(e) => setNewChName(e.target.value)}
              placeholder="Chapter Name"
              className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-xs font-bold"
            />
            <input
              type="text"
              value={newChUnit}
              onChange={(e) => setNewChUnit(e.target.value)}
              placeholder="Unit Name"
              className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-xs font-bold"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newChSubj}
                onChange={(e) => setNewChSubj(e.target.value)}
                className="px-3 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-xs font-bold"
              >
                {studySubjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <select
                value={newChPri}
                onChange={(e) => setNewChPri(e.target.value as ChapterPriority)}
                className="px-3 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-xs font-bold"
              >
                {(['A', 'B', 'C', 'D'] as ChapterPriority[]).map((p) => (
                  <option key={p} value={p}>
                    Priority {p}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => {
                if (!newChName.trim()) return;
                addChapter({
                  name: newChName.trim(),
                  unitName: newChUnit.trim() || 'Custom',
                  subjectId: newChSubj,
                  priority: newChPri,
                });
                setNewChName('');
                setAddChapterOpen(false);
              }}
              className="w-full py-2.5 rounded-xl bg-brand-500 text-white text-xs font-bold"
            >
              Create Chapter
            </button>
          </div>
        </div>
      )}

      {/* Add Subject Modal */}
      {addSubjectOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-[2rem] bg-white dark:bg-[#141417] border border-zinc-200 dark:border-white/10 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">Add Subject</h3>
              <button type="button" onClick={() => setAddSubjectOpen(false)}>
                <X className="w-4 h-4 text-zinc-400" />
              </button>
            </div>
            <input
              type="text"
              value={newSubjName}
              onChange={(e) => setNewSubjName(e.target.value)}
              placeholder="Subject Name (e.g. Biology)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-xs font-bold"
            />
            <input
              type="text"
              value={newSubjShort}
              onChange={(e) => setNewSubjShort(e.target.value)}
              placeholder="Short Tag (e.g. BIO)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-xs font-bold"
            />
            <button
              type="button"
              onClick={() => {
                if (!newSubjName.trim()) return;
                addSubject(
                  newSubjName.trim(),
                  newSubjShort.trim() || newSubjName.slice(0, 4),
                  'teal'
                );
                setNewSubjName('');
                setNewSubjShort('');
                setAddSubjectOpen(false);
              }}
              className="w-full py-2.5 rounded-xl bg-brand-500 text-white text-xs font-bold"
            >
              Add Subject
            </button>
          </div>
        </div>
      )}

      {/* Add Resource Modal */}
      {resourceChapterId && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-[2rem] bg-white dark:bg-[#141417] border border-zinc-200 dark:border-white/10 p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">Add Resource</h3>
              <button type="button" onClick={() => setResourceChapterId(null)}>
                <X className="w-4 h-4 text-zinc-400" />
              </button>
            </div>
            <input
              type="text"
              value={resTitle}
              onChange={(e) => setResTitle(e.target.value)}
              placeholder="Title (e.g. ABJ Sir Lecture Notes)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-xs font-bold"
            />
            <select
              value={resType}
              onChange={(e) => setResType(e.target.value as typeof resType)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-xs font-bold"
            >
              <option value="Video">Video</option>
              <option value="PDF">PDF</option>
              <option value="Notes">Notes</option>
              <option value="Link">Link</option>
            </select>
            <input
              type="url"
              value={resUrl}
              onChange={(e) => setResUrl(e.target.value)}
              placeholder="https://..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-xs font-bold"
            />
            <button
              type="button"
              onClick={() => {
                if (!resTitle.trim()) return;
                updateChapterProgress(resourceChapterId, (p) => ({
                  ...p,
                  resources: [
                    ...p.resources,
                    {
                      id: uid('res'),
                      title: resTitle.trim(),
                      type: resType,
                      url: resUrl.trim() || 'https://chaosprep.in',
                    },
                  ],
                }));
                setResTitle('');
                setResUrl('');
                setResourceChapterId(null);
              }}
              className="w-full py-2.5 rounded-xl bg-brand-500 text-white text-xs font-bold"
            >
              Save Resource
            </button>
          </div>
        </div>
      )}

      {/* Customize Syllabus Tracker Modal */}
      {customizeOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-[2rem] bg-white dark:bg-[#141417] border border-zinc-200 dark:border-white/10 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">Customize Syllabus Tracker</h3>
              <button type="button" onClick={() => setCustomizeOpen(false)}>
                <X className="w-4 h-4 text-zinc-400" />
              </button>
            </div>
            <div className="flex p-1 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-xs font-bold">
              {(['fields', 'bulk', 'restore'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setCustomTab(t)}
                  className={`flex-1 py-1.5 rounded-lg capitalize ${
                    customTab === t ? 'bg-brand-500 text-white' : 'text-zinc-500'
                  }`}
                >
                  {t === 'fields'
                    ? 'Tracker Fields'
                    : t === 'bulk'
                      ? 'Bulk Add Chapters'
                      : 'Visibility & Restore'}
                </button>
              ))}
            </div>

            {customTab === 'fields' && (
              <div className="space-y-3 text-xs">
                {data.trackerFields.map((f) => (
                  <div
                    key={f.id}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-900"
                  >
                    <div>
                      <span className="font-bold">{f.label}</span>
                      <span className="ml-2 text-[10px] text-zinc-400 uppercase">{f.kind}</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={f.enabled}
                      onChange={(e) =>
                        setTrackerFields(
                          data.trackerFields.map((x) =>
                            x.id === f.id ? { ...x, enabled: e.target.checked } : x
                          )
                        )
                      }
                      className="fancy-checkbox"
                    />
                  </div>
                ))}
                <div className="flex gap-2 pt-2">
                  <input
                    type="text"
                    value={newFieldLabel}
                    onChange={(e) => setNewFieldLabel(e.target.value)}
                    placeholder="Custom field (e.g. NCERT, Short Notes)"
                    className="flex-1 px-3 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-900"
                  />
                  <select
                    value={newFieldKind}
                    onChange={(e) => setNewFieldKind(e.target.value as typeof newFieldKind)}
                    className="px-2 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-900 font-bold"
                  >
                    <option value="counter">Counter</option>
                    <option value="checkbox">Checkbox</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      if (!newFieldLabel.trim()) return;
                      setTrackerFields([
                        ...data.trackerFields,
                        {
                          id: uid('fld'),
                          label: newFieldLabel.trim(),
                          short: newFieldLabel.trim().slice(0, 4).toUpperCase(),
                          kind: newFieldKind,
                          enabled: true,
                        },
                      ]);
                      setNewFieldLabel('');
                    }}
                    className="px-3 py-2 rounded-xl bg-brand-500 text-white font-bold"
                  >
                    Add
                  </button>
                </div>
              </div>
            )}

            {customTab === 'bulk' && (
              <div className="space-y-3 text-xs">
                <select
                  value={bulkSubj}
                  onChange={(e) => setBulkSubj(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-900 font-bold"
                >
                  {studySubjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <textarea
                  rows={4}
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder="One chapter per line..."
                  className="w-full p-3 rounded-xl bg-zinc-100 dark:bg-zinc-900"
                />
                <button
                  type="button"
                  onClick={() => {
                    bulkText
                      .split('\n')
                      .map((l) => l.trim())
                      .filter(Boolean)
                      .forEach((name) =>
                        addChapter({
                          name,
                          unitName: 'Custom Bulk',
                          subjectId: bulkSubj,
                          priority: 'B',
                        })
                      );
                    setBulkText('');
                    setCustomizeOpen(false);
                  }}
                  className="w-full py-2.5 rounded-xl bg-brand-500 text-white font-bold"
                >
                  Import Chapters
                </button>
              </div>
            )}

            {customTab === 'restore' && (
              <div className="text-xs space-y-3">
                <p className="text-zinc-500">
                  Restore default 81-chapter JEE syllabus &amp; tracker fields.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    resetSyllabusProgress();
                    setCustomizeOpen(false);
                  }}
                  className="w-full py-2.5 rounded-xl bg-rose-500 text-white font-bold"
                >
                  Reset All Syllabus Progress
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
