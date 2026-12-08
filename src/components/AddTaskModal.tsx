import React, { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { useChaos } from '../store/useChaosStore';
import { SUBJECT_PALETTE } from '../data/syllabus';
import { addDaysStr } from '../utils/helpers';

export const AddTaskModal: React.FC = () => {
  const {
    data,
    addTaskModalOpen,
    setAddTaskModalOpen,
    addTaskInitialDate,
    addTask,
    addMockTest,
    addMockCategory,
    logicalToday,
  } = useChaos();

  const [tab, setTab] = useState<'task' | 'dayplan'>('task');
  const [subjectId, setSubjectId] = useState('sub_physics');
  const [title, setTitle] = useState('');
  const [hours, setHours] = useState(1);
  const [mins, setMins] = useState(0);
  const [whenMode, setWhenMode] = useState<'today' | 'tomorrow' | 'pick'>('pick');
  const [dateStr, setDateStr] = useState(addTaskInitialDate);
  const [showTimeSlot, setShowTimeSlot] = useState(false);
  const [timeSlot, setTimeSlot] = useState('09:00');
  const [showRepeat, setShowRepeat] = useState(false);
  const [repeat, setRepeat] = useState<'none' | 'daily' | 'weekdays' | 'weekly'>('none');

  // Mock Test logging mode
  const [mockSubMode, setMockSubMode] = useState<'schedule' | 'log'>('schedule');
  const [mockCategory, setMockCategory] = useState(data.mockCategories[0] || 'Full Syllabus');
  const [newCategoryInput, setNewCategoryInput] = useState('');
  const [showNewCat, setShowNewCat] = useState(false);
  const [phyObt, setPhyObt] = useState(0);
  const [phyMax, setPhyMax] = useState(100);
  const [chemObt, setChemObt] = useState(0);
  const [chemMax, setChemMax] = useState(100);
  const [mathObt, setMathObt] = useState(0);
  const [mathMax, setMathMax] = useState(100);
  const [attempted, setAttempted] = useState(0);
  const [correct, setCorrect] = useState(0);

  useEffect(() => {
    if (addTaskModalOpen) {
      setDateStr(addTaskInitialDate || logicalToday);
      setWhenMode(
        addTaskInitialDate === logicalToday
          ? 'today'
          : addTaskInitialDate === addDaysStr(logicalToday, 1)
            ? 'tomorrow'
            : 'pick'
      );
    }
  }, [addTaskModalOpen, addTaskInitialDate, logicalToday]);

  if (!addTaskModalOpen) return null;

  const isMock = subjectId === 'MockTest';

  const handleSave = (keepOpen = false) => {
    if (isMock && mockSubMode === 'log') {
      const totalObt = Number(phyObt) + Number(chemObt) + Number(mathObt);
      const totalMax = Number(phyMax) + Number(chemMax) + Number(mathMax);
      addMockTest({
        title: title.trim() || `${mockCategory} Mock`,
        category: mockCategory,
        date: dateStr,
        scores: [
          { subjectId: 'sub_physics', obtained: Number(phyObt), max: Number(phyMax) },
          { subjectId: 'sub_chemistry', obtained: Number(chemObt), max: Number(chemMax) },
          { subjectId: 'sub_maths', obtained: Number(mathObt), max: Number(mathMax) },
        ],
        totalObtained: totalObt,
        totalMax: Math.max(1, totalMax),
        attempted: Number(attempted),
        correct: Number(correct),
      });
      setTitle('');
      if (!keepOpen) setAddTaskModalOpen(false);
      return;
    }

    if (!title.trim()) return;
    addTask({
      title: title.trim(),
      subjectId,
      date: dateStr,
      durationMinutes: Math.max(5, hours * 60 + mins),
      timeSlot: showTimeSlot ? timeSlot : undefined,
      repeat: showRepeat ? repeat : 'none',
      completed: false,
      isDayPlan: tab === 'dayplan',
    });
    setTitle('');
    if (!keepOpen) setAddTaskModalOpen(false);
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-[2rem] bg-white dark:bg-[#141417] border border-zinc-200 dark:border-white/10 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-200 dark:border-white/10">
          <h3 className="text-base font-extrabold tracking-tight">New Task</h3>
          <div className="flex items-center gap-2">
            <div className="flex p-0.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setTab('task')}
                className={`px-3 py-1 rounded-lg transition-colors ${
                  tab === 'task'
                    ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-sm'
                    : 'text-zinc-500'
                }`}
              >
                Study Task
              </button>
              <button
                type="button"
                onClick={() => setTab('dayplan')}
                className={`px-3 py-1 rounded-lg transition-colors ${
                  tab === 'dayplan'
                    ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-sm'
                    : 'text-zinc-500'
                }`}
              >
                Day Plan
              </button>
            </div>
            <button
              type="button"
              onClick={() => setAddTaskModalOpen(false)}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Subject Pills */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-2">
              Subject
            </label>
            <div className="flex flex-wrap gap-2">
              {data.subjects.map((sub) => {
                const pal = SUBJECT_PALETTE[sub.colorKey] || SUBJECT_PALETTE.blue;
                const active = subjectId === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setSubjectId(sub.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-all ${
                      active
                        ? `${pal.badge} ring-1 ring-current`
                        : 'bg-zinc-100 dark:bg-zinc-900 border-transparent text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${pal.dot}`} />
                    {sub.name === 'MockTest' ? 'Mock test' : sub.name}
                  </button>
                );
              })}
            </div>
          </div>

          {isMock && (
            <div className="flex p-1 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-xs font-bold">
              <button
                type="button"
                onClick={() => setMockSubMode('schedule')}
                className={`flex-1 py-1.5 rounded-lg transition-colors ${
                  mockSubMode === 'schedule'
                    ? 'bg-white dark:bg-zinc-800 shadow-sm text-zinc-900 dark:text-white'
                    : 'text-zinc-500'
                }`}
              >
                Schedule Mock
              </button>
              <button
                type="button"
                onClick={() => setMockSubMode('log')}
                className={`flex-1 py-1.5 rounded-lg transition-colors ${
                  mockSubMode === 'log'
                    ? 'bg-brand-500 text-white shadow-sm'
                    : 'text-zinc-500'
                }`}
              >
                Log Results
              </button>
            </div>
          )}

          {/* Title */}
          <div>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                isMock && mockSubMode === 'log'
                  ? 'Mock Test Title (e.g. AITS Full Test #4)'
                  : 'What do you want to accomplish?'
              }
              className="w-full px-4 py-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm font-medium focus:outline-none focus:border-brand-500"
              autoFocus
            />
          </div>

          {isMock && mockSubMode === 'log' ? (
            <div className="space-y-4">
              {/* Category */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                    Category
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowNewCat((v) => !v)}
                    className="text-[11px] font-bold text-brand-500 hover:underline"
                  >
                    + Manage Categories
                  </button>
                </div>
                <select
                  value={mockCategory}
                  onChange={(e) => setMockCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs font-bold"
                >
                  {data.mockCategories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                {showNewCat && (
                  <div className="flex gap-2 mt-2">
                    <input
                      type="text"
                      value={newCategoryInput}
                      onChange={(e) => setNewCategoryInput(e.target.value)}
                      placeholder="New category name..."
                      className="flex-1 px-3 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        addMockCategory(newCategoryInput);
                        setMockCategory(newCategoryInput.trim() || mockCategory);
                        setNewCategoryInput('');
                        setShowNewCat(false);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-brand-500 text-white text-xs font-bold"
                    >
                      Add
                    </button>
                  </div>
                )}
              </div>

              {/* PHY / CHEM / MATH */}
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: 'PHY', obt: phyObt, setObt: setPhyObt, max: phyMax, setMax: setPhyMax },
                  { label: 'CHEM', obt: chemObt, setObt: setChemObt, max: chemMax, setMax: setChemMax },
                  { label: 'MATH', obt: mathObt, setObt: setMathObt, max: mathMax, setMax: setMathMax },
                ].map((s) => (
                  <div key={s.label} className="p-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 space-y-1.5">
                    <div className="text-[10px] font-extrabold text-zinc-400">{s.label}</div>
                    <div className="flex items-center gap-1 text-xs">
                      <input
                        type="number"
                        value={s.obt}
                        onChange={(e) => s.setObt(Number(e.target.value))}
                        className="w-full px-2 py-1 rounded bg-white dark:bg-zinc-800 font-bold text-center"
                        placeholder="Obt"
                      />
                      <span className="text-zinc-500">/</span>
                      <input
                        type="number"
                        value={s.max}
                        onChange={(e) => s.setMax(Number(e.target.value))}
                        className="w-full px-2 py-1 rounded bg-white dark:bg-zinc-800 font-bold text-center"
                        placeholder="Max"
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Accuracy Tracking */}
              <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-zinc-100 dark:bg-zinc-900">
                <div>
                  <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-1">
                    Attempted
                  </label>
                  <input
                    type="number"
                    value={attempted}
                    onChange={(e) => setAttempted(Number(e.target.value))}
                    className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-zinc-800 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-zinc-400 uppercase mb-1">
                    Correct
                  </label>
                  <input
                    type="number"
                    value={correct}
                    onChange={(e) => setCorrect(Number(e.target.value))}
                    className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-zinc-800 text-xs font-bold"
                  />
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Duration & When */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-1.5">
                    Duration
                  </label>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 flex items-center gap-1 px-3 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-900">
                      <input
                        type="number"
                        min={0}
                        max={12}
                        value={hours}
                        onChange={(e) => setHours(Number(e.target.value))}
                        className="w-full bg-transparent text-xs font-bold focus:outline-none"
                      />
                      <span className="text-[11px] font-bold text-zinc-400">h</span>
                    </div>
                    <div className="flex-1 flex items-center gap-1 px-3 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-900">
                      <input
                        type="number"
                        min={0}
                        max={59}
                        value={mins}
                        onChange={(e) => setMins(Number(e.target.value))}
                        className="w-full bg-transparent text-xs font-bold focus:outline-none"
                      />
                      <span className="text-[11px] font-bold text-zinc-400">m</span>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-1.5">
                    When
                  </label>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setWhenMode('today');
                        setDateStr(logicalToday);
                      }}
                      className={`flex-1 py-2 rounded-xl text-[11px] font-bold border ${
                        whenMode === 'today'
                          ? 'bg-brand-500/15 border-brand-500 text-brand-500'
                          : 'bg-zinc-100 dark:bg-zinc-900 border-transparent text-zinc-500'
                      }`}
                    >
                      Today
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setWhenMode('tomorrow');
                        setDateStr(addDaysStr(logicalToday, 1));
                      }}
                      className={`flex-1 py-2 rounded-xl text-[11px] font-bold border ${
                        whenMode === 'tomorrow'
                          ? 'bg-brand-500/15 border-brand-500 text-brand-500'
                          : 'bg-zinc-100 dark:bg-zinc-900 border-transparent text-zinc-500'
                      }`}
                    >
                      Tomorrow
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="date"
                  value={dateStr}
                  onChange={(e) => {
                    setDateStr(e.target.value);
                    setWhenMode('pick');
                  }}
                  className="px-3 py-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-xs font-bold border border-zinc-200 dark:border-zinc-800"
                />

                <button
                  type="button"
                  onClick={() => setShowTimeSlot((v) => !v)}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold bg-zinc-100 dark:bg-zinc-900 text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
                >
                  + Add time slot
                </button>
                <button
                  type="button"
                  onClick={() => setShowRepeat((v) => !v)}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold bg-zinc-100 dark:bg-zinc-900 text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
                >
                  + Repeat
                </button>
              </div>

              {(showTimeSlot || showRepeat) && (
                <div className="flex flex-wrap gap-3">
                  {showTimeSlot && (
                    <input
                      type="time"
                      value={timeSlot}
                      onChange={(e) => setTimeSlot(e.target.value)}
                      className="px-3 py-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-xs font-bold border border-zinc-200 dark:border-zinc-800"
                    />
                  )}
                  {showRepeat && (
                    <select
                      value={repeat}
                      onChange={(e) => setRepeat(e.target.value as typeof repeat)}
                      className="px-3 py-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-xs font-bold border border-zinc-200 dark:border-zinc-800"
                    >
                      <option value="none">No repeat</option>
                      <option value="daily">Daily</option>
                      <option value="weekdays">Weekdays</option>
                      <option value="weekly">Weekly</option>
                    </select>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-zinc-200 dark:border-white/10 bg-zinc-50/50 dark:bg-black/20">
          <button
            type="button"
            onClick={() => handleSave(true)}
            className="px-4 py-2.5 rounded-xl text-xs font-bold text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-white/5"
          >
            Add another
          </button>
          <button
            type="button"
            onClick={() => handleSave(false)}
            className="px-5 py-2.5 rounded-xl text-xs font-bold bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 flex items-center gap-1.5 shadow-md hover:opacity-90"
          >
            <Plus className="w-3.5 h-3.5" />
            {isMock && mockSubMode === 'log' ? 'Save Results' : 'Add to Plan'}
          </button>
        </div>
      </div>
    </div>
  );
};
