import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Flame,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useChaos } from '../store/useChaosStore';
import { SUBJECT_PALETTE } from '../data/syllabus';
import { MistakeType, NavView } from '../types/chaosprep';
import { addDaysStr, getMonthGridDates, toDateStr } from '../utils/helpers';

export const StatsView: React.FC = () => {
  const {
    data,
    activeView,
    setActiveView,
    addMockTest,
    deleteMockTest,
    addErrorLog,
    deleteErrorLog,
    setDailyQuestionCount,
    updateSettings,
    logicalToday,
  } = useChaos();

  // Mocks state
  const [mockModalOpen, setMockModalOpen] = useState(false);
  const [mockTitle, setMockTitle] = useState('');
  const [mockCat, setMockCat] = useState(data.mockCategories[0] || 'Full Syllabus');
  const [mockDate, setMockDate] = useState(logicalToday);
  const [phyObt, setPhyObt] = useState(65);
  const [phyMax, setPhyMax] = useState(100);
  const [chemObt, setChemObt] = useState(72);
  const [chemMax, setChemMax] = useState(100);
  const [mathObt, setMathObt] = useState(58);
  const [mathMax, setMathMax] = useState(100);
  const [mockAtt, setMockAtt] = useState(60);
  const [mockCorr, setMockCorr] = useState(51);
  const [catFilter, setCatFilter] = useState('All Tests');
  const [percentMode, setPercentMode] = useState(false);

  // Error log state
  const [errSubj, setErrSubj] = useState('sub_physics');
  const [errChapter, setErrChapter] = useState('');
  const [errType, setErrType] = useState<MistakeType>('Conceptual');
  const [errMockId, setErrMockId] = useState('');
  const [errDesc, setErrDesc] = useState('');
  const [errFilterSubj, setErrFilterSubj] = useState('all');
  const [errFilterType, setErrFilterType] = useState('all');

  // Daily questions state
  const [qDate, setQDate] = useState(logicalToday);
  const studySubjects = useMemo(
    () => data.subjects.filter((s) => s.id !== 'MockTest'),
    [data.subjects]
  );

  // Filtered mocks
  const filteredMocks = useMemo(() => {
    const list =
      catFilter === 'All Tests'
        ? data.mockTests
        : data.mockTests.filter((m) => m.category === catFilter);
    return [...list].sort((a, b) => a.date.localeCompare(b.date));
  }, [data.mockTests, catFilter]);

  const mockKpis = useMemo(() => {
    if (filteredMocks.length === 0) {
      return { taken: 0, avg: '—', best: '—', trend: '—', accuracy: '—' };
    }
    const vals = filteredMocks.map((m) =>
      percentMode ? Math.round((m.totalObtained / m.totalMax) * 100) : m.totalObtained
    );
    const avgVal = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
    const bestVal = Math.max(...vals);
    const last = vals[vals.length - 1];
    const prev = vals.length > 1 ? vals[vals.length - 2] : last;
    const diff = last - prev;
    const totAtt = filteredMocks.reduce((a, m) => a + m.attempted, 0);
    const totCor = filteredMocks.reduce((a, m) => a + m.correct, 0);
    const acc = totAtt > 0 ? `${Math.round((totCor / totAtt) * 100)}%` : '—';
    return {
      taken: filteredMocks.length,
      avg: percentMode ? `${avgVal}%` : `${avgVal}`,
      best: percentMode ? `${bestVal}%` : `${bestVal}`,
      trend: filteredMocks.length < 2 ? '—' : `${diff >= 0 ? '+' : ''}${diff}${percentMode ? '%' : ''}`,
      accuracy: acc,
    };
  }, [filteredMocks, percentMode]);

  // Error log filtered
  const chapterOptions = useMemo(
    () => data.chapters.filter((c) => c.subjectId === errSubj),
    [data.chapters, errSubj]
  );

  const filteredErrors = useMemo(
    () =>
      data.errorLogs.filter((e) => {
        if (errFilterSubj !== 'all' && e.subjectId !== errFilterSubj) return false;
        if (errFilterType !== 'all' && e.mistakeType !== errFilterType) return false;
        return true;
      }),
    [data.errorLogs, errFilterSubj, errFilterType]
  );

  const mistakeProfile = useMemo(() => {
    const counts: Record<MistakeType, number> = {
      Conceptual: 0,
      Calculative: 0,
      'Silly Mistake': 0,
      Formula: 0,
    };
    data.errorLogs.forEach((e) => {
      counts[e.mistakeType] = (counts[e.mistakeType] || 0) + 1;
    });
    return counts;
  }, [data.errorLogs]);

  // Daily questions computations
  const qCounts = data.dailyQuestions[qDate]?.counts || {};
  const qTotal = studySubjects.reduce((sum, s) => sum + (qCounts[s.id] || 0), 0);
  const [draftCounts, setDraftCounts] = useState<Record<string, number> | null>(null);

  const activeCounts = draftCounts || qCounts;
  const activeTotal = studySubjects.reduce((sum, s) => sum + (activeCounts[s.id] || 0), 0);

  const qStreak = useMemo(() => {
    let s = 0;
    let cur = logicalToday;
    const sumDay = (d: string) =>
      Object.values(data.dailyQuestions[d]?.counts || {}).reduce((a, b) => a + b, 0);
    if (sumDay(cur) === 0) cur = addDaysStr(cur, -1);
    while (sumDay(cur) > 0) {
      s++;
      cur = addDaysStr(cur, -1);
    }
    return s;
  }, [data.dailyQuestions, logicalToday]);

  const last7Q = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const dStr = addDaysStr(logicalToday, i - 6);
      const total = Object.values(data.dailyQuestions[dStr]?.counts || {}).reduce((a, b) => a + b, 0);
      const [y, m, d] = dStr.split('-').map(Number);
      const label = new Date(y, m - 1, d).toLocaleDateString([], { weekday: 'short' });
      return { date: dStr, label, total };
    });
  }, [data.dailyQuestions, logicalToday]);

  const nowDate = new Date();
  const monthGrid = useMemo(
    () => getMonthGridDates(nowDate.getFullYear(), nowDate.getMonth()),
    []
  );
  const monthQTotal = useMemo(() => {
    return monthGrid.reduce((sum, dt) => {
      if (dt.getMonth() !== nowDate.getMonth()) return sum;
      const dStr = toDateStr(dt);
      const daySum = Object.values(data.dailyQuestions[dStr]?.counts || {}).reduce((a, b) => a + b, 0);
      return sum + daySum;
    }, 0);
  }, [monthGrid, data.dailyQuestions]);

  return (
    <div className="space-y-6">
      {/* Sub-navigation strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex p-1 rounded-2xl glass-card text-xs font-bold gap-1">
          {(
            [
              ['stats-mocks', 'Mocks Data'],
              ['stats-errors', 'Error Tracking'],
              ['stats-questions', 'Daily Questions'],
            ] as [NavView, string][]
          ).map(([v, label]) => (
            <button
              key={v}
              type="button"
              onClick={() => setActiveView(v)}
              className={`px-4 py-2 rounded-xl transition-colors ${
                activeView === v
                  ? 'bg-brand-500 text-white shadow-sm'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* 1. MOCKS DATA */}
      {activeView === 'stats-mocks' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-extrabold tracking-tight">Analytics</h1>
            <button
              type="button"
              onClick={() => setMockModalOpen(true)}
              className="px-4 py-2.5 rounded-xl text-xs font-bold bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 flex items-center gap-1.5 shadow-md"
            >
              <Plus className="w-4 h-4" /> Add Mock
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              ['Tests Taken', mockKpis.taken],
              ['Avg Score', mockKpis.avg],
              ['Best Score', mockKpis.best],
              ['Recent Trend', mockKpis.trend],
              ['Accuracy', mockKpis.accuracy],
            ].map(([label, val]) => (
              <div key={String(label)} className="glass-card rounded-2xl p-4">
                <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                  {label}
                </div>
                <div className="text-2xl font-black mt-1">{val}</div>
              </div>
            ))}
          </div>

          {/* Performance Trajectory */}
          <div className="glass-card rounded-3xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold">Performance Trajectory</h3>
              <div className="flex items-center gap-2">
                <select
                  value={catFilter}
                  onChange={(e) => setCatFilter(e.target.value)}
                  className="px-3 py-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-xs font-bold"
                >
                  <option value="All Tests">All Tests</option>
                  {data.mockCategories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setPercentMode((v) => !v)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                    percentMode ? 'bg-brand-500 text-white' : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-500'
                  }`}
                >
                  %
                </button>
              </div>
            </div>

            {filteredMocks.length === 0 ? (
              <div className="py-12 text-center text-xs text-zinc-500">
                Log your first mock test to visualize your score trajectory.
              </div>
            ) : (
              <div className="h-48 w-full flex items-end gap-4 pt-4">
                {filteredMocks.map((m) => {
                  const val = percentMode
                    ? Math.round((m.totalObtained / m.totalMax) * 100)
                    : m.totalObtained;
                  const maxPossible = percentMode ? 100 : m.totalMax;
                  const hPct = Math.max(6, Math.round((val / maxPossible) * 100));
                  return (
                    <div key={m.id} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                      <span className="text-[11px] font-black text-brand-500">
                        {val}
                        {percentMode ? '%' : ''}
                      </span>
                      <div
                        className="w-full max-w-[44px] rounded-t-xl bg-gradient-to-t from-brand-600 to-brand-400 transition-all"
                        style={{ height: `${hPct}%` }}
                      />
                      <span className="text-[10px] font-bold text-zinc-400 truncate max-w-[80px]">
                        {m.title}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Test History */}
          <div className="glass-card rounded-3xl p-5 space-y-3">
            <h3 className="text-sm font-extrabold">Test History</h3>
            {filteredMocks.length === 0 ? (
              <div className="text-xs text-zinc-500 py-6 text-center">No mock tests logged yet.</div>
            ) : (
              <div className="space-y-2">
                {[...filteredMocks].reverse().map((m) => (
                  <div
                    key={m.id}
                    className="p-4 rounded-2xl bg-zinc-100/70 dark:bg-zinc-900/70 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="font-extrabold text-sm">{m.title}</div>
                      <div className="text-[11px] text-zinc-500">
                        {m.date} · {m.category} · Accuracy:{' '}
                        {m.attempted > 0 ? `${Math.round((m.correct / m.attempted) * 100)}%` : '—'}
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="flex gap-2">
                        {m.scores.map((sc) => {
                          const s = data.subjects.find((x) => x.id === sc.subjectId);
                          return (
                            <span
                              key={sc.subjectId}
                              className="px-2 py-1 rounded-lg bg-white dark:bg-zinc-800 font-bold text-[11px]"
                            >
                              {s?.short || sc.subjectId}: {sc.obtained}/{sc.max}
                            </span>
                          );
                        })}
                      </div>
                      <div className="text-base font-black text-brand-500">
                        {m.totalObtained}/{m.totalMax}
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteMockTest(m.id)}
                        className="text-zinc-400 hover:text-rose-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Add Mock Modal */}
          {mockModalOpen && (
            <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
              <div className="w-full max-w-md rounded-[2rem] bg-white dark:bg-[#141417] border border-zinc-200 dark:border-white/10 p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-extrabold">Log Mock Results</h3>
                  <button type="button" onClick={() => setMockModalOpen(false)}>
                    <X className="w-4 h-4 text-zinc-400" />
                  </button>
                </div>
                <input
                  type="text"
                  value={mockTitle}
                  onChange={(e) => setMockTitle(e.target.value)}
                  placeholder="Mock Title (e.g. QFT #3)"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-xs font-bold"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={mockCat}
                    onChange={(e) => setMockCat(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-xs font-bold"
                  >
                    {data.mockCategories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    value={mockDate}
                    onChange={(e) => setMockDate(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-xs font-bold"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  {[
                    ['PHY', phyObt, setPhyObt, phyMax, setPhyMax],
                    ['CHEM', chemObt, setChemObt, chemMax, setChemMax],
                    ['MATH', mathObt, setMathObt, mathMax, setMathMax],
                  ].map(([lbl, o, setO, mx, setMx]) => (
                    <div key={String(lbl)} className="p-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-900">
                      <div className="text-[10px] font-bold text-zinc-400 mb-1">{String(lbl)}</div>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          value={o as number}
                          onChange={(e) => (setO as (v: number) => void)(Number(e.target.value))}
                          className="w-full px-1 py-1 rounded bg-white dark:bg-zinc-800 text-center font-bold"
                        />
                        <span>/</span>
                        <input
                          type="number"
                          value={mx as number}
                          onChange={(e) => (setMx as (v: number) => void)(Number(e.target.value))}
                          className="w-full px-1 py-1 rounded bg-white dark:bg-zinc-800 text-center font-bold"
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <label className="p-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-900">
                    <span className="text-[10px] font-bold text-zinc-400 block">Attempted</span>
                    <input
                      type="number"
                      value={mockAtt}
                      onChange={(e) => setMockAtt(Number(e.target.value))}
                      className="w-full bg-transparent font-bold mt-0.5"
                    />
                  </label>
                  <label className="p-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-900">
                    <span className="text-[10px] font-bold text-zinc-400 block">Correct</span>
                    <input
                      type="number"
                      value={mockCorr}
                      onChange={(e) => setMockCorr(Number(e.target.value))}
                      className="w-full bg-transparent font-bold mt-0.5"
                    />
                  </label>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    addMockTest({
                      title: mockTitle.trim() || `${mockCat} Mock`,
                      category: mockCat,
                      date: mockDate,
                      scores: [
                        { subjectId: 'sub_physics', obtained: phyObt, max: phyMax },
                        { subjectId: 'sub_chemistry', obtained: chemObt, max: chemMax },
                        { subjectId: 'sub_maths', obtained: mathObt, max: mathMax },
                      ],
                      totalObtained: phyObt + chemObt + mathObt,
                      totalMax: Math.max(1, phyMax + chemMax + mathMax),
                      attempted: mockAtt,
                      correct: mockCorr,
                    });
                    setMockTitle('');
                    setMockModalOpen(false);
                  }}
                  className="w-full py-2.5 rounded-xl bg-brand-500 text-white text-xs font-bold"
                >
                  Save Mock Result
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 2. ERROR TRACKING */}
      {activeView === 'stats-errors' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-extrabold tracking-tight">Error Log</h1>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 rounded-xl text-xs font-bold glass-card flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" /> Export PDF
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Log a New Mistake Form */}
            <div className="glass-card rounded-3xl p-5 space-y-3 lg:col-span-2">
              <h3 className="text-sm font-extrabold">Log a New Mistake</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">
                    Subject
                  </label>
                  <select
                    value={errSubj}
                    onChange={(e) => {
                      setErrSubj(e.target.value);
                      setErrChapter('');
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-900 font-bold"
                  >
                    {studySubjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">
                    Topic / Chapter
                  </label>
                  <select
                    value={errChapter}
                    onChange={(e) => setErrChapter(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-900 font-bold"
                  >
                    <option value="">Select chapter...</option>
                    {chapterOptions.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">
                    Type of Mistake
                  </label>
                  <select
                    value={errType}
                    onChange={(e) => setErrType(e.target.value as MistakeType)}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-900 font-bold"
                  >
                    <option value="Conceptual">Conceptual</option>
                    <option value="Calculative">Calculative</option>
                    <option value="Silly Mistake">Silly Mistake</option>
                    <option value="Formula">Formula</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">
                    Linked Mock Test (Optional)
                  </label>
                  <select
                    value={errMockId}
                    onChange={(e) => setErrMockId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-900 font-bold"
                  >
                    <option value="">None</option>
                    {data.mockTests.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.title} ({m.date})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-bold uppercase text-zinc-400">
                    Mistake Description
                  </span>
                  <span className="text-[10px] text-zinc-400">Markdown supported</span>
                </div>
                <textarea
                  rows={3}
                  value={errDesc}
                  onChange={(e) => setErrDesc(e.target.value)}
                  placeholder="What tripped you up? Write the correct concept or trap to avoid..."
                  className="w-full p-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-xs focus:outline-none focus:border-brand-500"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!errDesc.trim()) return;
                  const linkedMock = data.mockTests.find((m) => m.id === errMockId);
                  addErrorLog({
                    subjectId: errSubj,
                    chapterName: errChapter || 'General',
                    mistakeType: errType,
                    mockTestId: linkedMock?.id,
                    mockTestTitle: linkedMock?.title,
                    description: errDesc.trim(),
                    date: logicalToday,
                  });
                  setErrDesc('');
                }}
                className="px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold"
              >
                Log Mistake
              </button>
            </div>

            {/* Mistake Profile */}
            <div className="glass-card rounded-3xl p-5 space-y-3">
              <h3 className="text-sm font-extrabold">Mistake Profile</h3>
              <div className="space-y-3 pt-1">
                {(['Conceptual', 'Calculative', 'Silly Mistake', 'Formula'] as MistakeType[]).map(
                  (t) => {
                    const count = mistakeProfile[t] || 0;
                    const pct = data.errorLogs.length
                      ? Math.round((count / data.errorLogs.length) * 100)
                      : 0;
                    return (
                      <div key={t} className="space-y-1 text-xs">
                        <div className="flex justify-between font-bold">
                          <span>{t}</span>
                          <span>
                            {count} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-brand-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  }
                )}
              </div>
            </div>
          </div>

          {/* Recent Errors */}
          <div className="glass-card rounded-3xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold">Recent Errors</h3>
              <div className="flex gap-2 text-xs">
                <select
                  value={errFilterSubj}
                  onChange={(e) => setErrFilterSubj(e.target.value)}
                  className="px-3 py-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 font-bold"
                >
                  <option value="all">All Subjects</option>
                  {studySubjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <select
                  value={errFilterType}
                  onChange={(e) => setErrFilterType(e.target.value)}
                  className="px-3 py-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 font-bold"
                >
                  <option value="all">All Types</option>
                  <option value="Conceptual">Conceptual</option>
                  <option value="Calculative">Calculative</option>
                  <option value="Silly Mistake">Silly Mistake</option>
                  <option value="Formula">Formula</option>
                </select>
              </div>
            </div>

            {filteredErrors.length === 0 ? (
              <div className="text-xs text-zinc-500 text-center py-8">
                No mistakes logged matching filters.
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredErrors.map((err) => {
                  const sub = data.subjects.find((s) => s.id === err.subjectId);
                  return (
                    <div
                      key={err.id}
                      className="p-4 rounded-2xl bg-zinc-100/70 dark:bg-zinc-900/70 flex items-start justify-between gap-3 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-extrabold">{sub?.name || err.subjectId}</span>
                          <span className="text-zinc-400">· {err.chapterName}</span>
                          <span className="px-2 py-0.5 rounded-md bg-brand-500/15 text-brand-500 font-bold text-[10px]">
                            {err.mistakeType}
                          </span>
                          {err.mockTestTitle && (
                            <span className="px-2 py-0.5 rounded-md bg-zinc-200 dark:bg-zinc-800 text-[10px] font-bold">
                              {err.mockTestTitle}
                            </span>
                          )}
                        </div>
                        <p className="text-zinc-700 dark:text-zinc-300 leading-relaxed">
                          {err.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteErrorLog(err.id)}
                        className="text-zinc-400 hover:text-rose-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. DAILY QUESTIONS */}
      {activeView === 'stats-questions' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-2xl font-extrabold tracking-tight">Daily Questions</h1>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1 glass-card rounded-xl px-2 py-1 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setQDate(addDaysStr(qDate, -1));
                    setDraftCounts(null);
                  }}
                  className="p-1"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="px-2">{qDate === logicalToday ? 'Today' : qDate}</span>
                <button
                  type="button"
                  onClick={() => {
                    setQDate(addDaysStr(qDate, 1));
                    setDraftCounts(null);
                  }}
                  className="p-1"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
              <span className="px-3 py-1.5 rounded-xl bg-brand-500/15 text-brand-500 text-xs font-extrabold flex items-center gap-1">
                <Flame className="w-3.5 h-3.5" /> Streak: {qStreak} Days
              </span>
            </div>
          </div>

          {/* Inputs Card */}
          <div className="glass-card rounded-3xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-bold">
                <span className="text-zinc-400">Daily Target:</span>
                <input
                  type="number"
                  min={1}
                  value={data.settings.dailyQuestionTarget}
                  onChange={(e) =>
                    updateSettings({ dailyQuestionTarget: Math.max(1, Number(e.target.value)) })
                  }
                  className="w-16 px-2 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-900 text-center font-black"
                />
                <span className="text-zinc-400">Qs</span>
              </div>
              <div className="text-sm font-black">
                Total Solved:{' '}
                <span className="text-brand-500">
                  {activeTotal} / {data.settings.dailyQuestionTarget}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {studySubjects.map((s) => {
                const pal = SUBJECT_PALETTE[s.colorKey] || SUBJECT_PALETTE.blue;
                return (
                  <div
                    key={s.id}
                    className="p-4 rounded-2xl bg-zinc-100/70 dark:bg-zinc-900/70 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: pal.hex }} />
                      <span className="text-xs font-extrabold">{s.name}</span>
                    </div>
                    <input
                      type="number"
                      min={0}
                      value={activeCounts[s.id] || 0}
                      onChange={(e) =>
                        setDraftCounts({
                          ...activeCounts,
                          [s.id]: Math.max(0, Number(e.target.value)),
                        })
                      }
                      className="w-20 px-3 py-1.5 rounded-xl bg-white dark:bg-zinc-800 text-center text-sm font-black"
                    />
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  studySubjects.forEach((s) => {
                    setDailyQuestionCount(qDate, s.id, activeCounts[s.id] || 0);
                  });
                  setDraftCounts(null);
                }}
                className="px-5 py-2.5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-bold shadow-md"
              >
                Save Update
              </button>
            </div>
          </div>

          {/* 7-Day Trend + Monthly Questions Heatmap */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="glass-card rounded-3xl p-5 space-y-4">
              <h3 className="text-sm font-extrabold">Last 7 Days Trend</h3>
              <div className="h-40 flex items-end gap-2 pt-4">
                {last7Q.map((d) => {
                  const maxQ = Math.max(data.settings.dailyQuestionTarget, ...last7Q.map((x) => x.total));
                  const hPct = Math.round((d.total / maxQ) * 100);
                  return (
                    <div key={d.date} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                      <span className="text-[10px] font-bold text-zinc-400">{d.total}</span>
                      <div
                        className="w-full max-w-[30px] rounded-t-lg bg-brand-500/80"
                        style={{ height: `${Math.max(4, hPct)}%` }}
                      />
                      <span className="text-[10px] font-bold text-zinc-400">{d.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="glass-card rounded-3xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold">Monthly Questions Heatmap</h3>
                <span className="text-[11px] font-bold text-brand-500">
                  MONTH: {monthQTotal} Qs
                </span>
              </div>
              <div className="grid grid-cols-7 gap-1.5 text-center">
                {monthGrid.slice(0, 35).map((dt) => {
                  const dStr = toDateStr(dt);
                  const inMonth = dt.getMonth() === nowDate.getMonth();
                  const tot = Object.values(data.dailyQuestions[dStr]?.counts || {}).reduce(
                    (a, b) => a + b,
                    0
                  );
                  const ratio = tot / Math.max(1, data.settings.dailyQuestionTarget);
                  const cls =
                    tot === 0
                      ? 'bg-zinc-100 dark:bg-zinc-900 text-zinc-400'
                      : ratio < 0.5
                        ? 'bg-brand-500/25 text-brand-500'
                        : ratio < 1
                          ? 'bg-brand-500/60 text-white'
                          : 'bg-emerald-500 text-white';
                  return (
                    <div
                      key={dStr}
                      title={`${dStr}: ${tot} Qs`}
                      className={`h-7 rounded-lg flex items-center justify-center text-[10px] font-bold ${
                        !inMonth ? 'opacity-25' : ''
                      } ${cls}`}
                    >
                      {dt.getDate()}
                    </div>
                  );
                })}
              </div>
              <div className="flex items-center justify-end gap-3 text-[10px] font-bold text-zinc-400 pt-1">
                <span>None</span>
                <span className="text-brand-500">&lt;50%</span>
                <span className="text-brand-400">&lt;100%</span>
                <span className="text-emerald-500">Target Met</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
