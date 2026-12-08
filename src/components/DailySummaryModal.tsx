import React, { useMemo, useRef, useState } from 'react';
import { Check, Copy, Download, Minus, Plus, X } from 'lucide-react';
import { useChaos } from '../store/useChaosStore';
import { SUBJECT_PALETTE } from '../data/syllabus';
import { addDaysStr, formatShortDuration } from '../utils/helpers';

const ACCENTS = [
  { id: 'violet', label: 'Violet', hex: '#8b5cf6' },
  { id: 'emerald', label: 'Emerald', hex: '#10b981' },
  { id: 'cyan', label: 'Cyan', hex: '#06b6d4' },
  { id: 'amber', label: 'Amber', hex: '#f59e0b' },
  { id: 'rose', label: 'Rose', hex: '#f43f5e' },
  { id: 'monochrome', label: 'Monochrome', hex: '#71717a' },
];

export const DailySummaryModal: React.FC = () => {
  const {
    data,
    dailySummaryOpen,
    setDailySummaryOpen,
    logicalToday,
    analytics,
  } = useChaos();

  const [dayCount, setDayCount] = useState(1);
  const [cardDark, setCardDark] = useState(true);
  const [accentHex, setAccentHex] = useState('#f59e0b');
  const [anonymous, setAnonymous] = useState(false);
  const [reflection, setReflection] = useState('');
  const [copiedMd, setCopiedMd] = useState(false);
  const [copiedImg, setCopiedImg] = useState(false);
  const cardRef = useRef<HTMLDivElement | null>(null);

  const todayTasks = useMemo(
    () => data.tasks.filter((t) => t.date === logicalToday),
    [data.tasks, logicalToday]
  );
  const todaySessions = useMemo(
    () => data.sessions.filter((s) => s.date === logicalToday),
    [data.sessions, logicalToday]
  );

  const todayQuestionsTotal = useMemo(() => {
    const counts = data.dailyQuestions[logicalToday]?.counts || {};
    return Object.values(counts).reduce((a, b) => a + b, 0);
  }, [data.dailyQuestions, logicalToday]);

  const subjectTotals = useMemo(() => {
    const map: Record<string, number> = {};
    for (const s of todaySessions) {
      map[s.subjectId] = (map[s.subjectId] || 0) + s.durationSeconds;
    }
    return map;
  }, [todaySessions]);

  const totalTodaySec = todaySessions.reduce((a, b) => a + b.durationSeconds, 0);

  if (!dailySummaryOpen) return null;

  const copyMarkdown = async () => {
    const lines = [
      `### 📅 ${anonymous ? 'Aspirant' : data.settings.displayName} — Day ${dayCount} (${logicalToday})`,
      reflection ? `> ${reflection}` : '',
      `- **Focused Today:** ${formatShortDuration(totalTodaySec)}`,
      `- **Questions Practiced:** ${todayQuestionsTotal} / ${data.settings.dailyQuestionTarget}`,
      `- **Study Streak:** ${analytics.streak} Days`,
      `- **Tasks Completed:** ${todayTasks.filter((t) => t.completed).length} / ${todayTasks.length}`,
      ...todayTasks.map((t) => `  - [${t.completed ? 'x' : ' '}] ${t.title}`),
    ].filter(Boolean);
    await navigator.clipboard.writeText(lines.join('\n'));
    setCopiedMd(true);
    setTimeout(() => setCopiedMd(false), 1800);
  };

  const renderToCanvas = (): HTMLCanvasElement => {
    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 560;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = cardDark ? '#09090b' : '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 18, canvas.width - 36, canvas.height - 36);

    ctx.fillStyle = accentHex;
    ctx.font = 'bold 28px Inter, sans-serif';
    ctx.fillText(`DAY ${dayCount} CHECK-IN · ${logicalToday}`, 48, 72);

    ctx.fillStyle = cardDark ? '#fafafa' : '#18181b';
    ctx.font = 'bold 22px Inter, sans-serif';
    ctx.fillText(anonymous ? 'Anonymous Aspirant' : data.settings.displayName, 48, 112);

    if (reflection) {
      ctx.fillStyle = cardDark ? '#a1a1aa' : '#52525b';
      ctx.font = '18px Inter, sans-serif';
      ctx.fillText(reflection.slice(0, 75), 48, 148);
    }

    const stats = [
      ['Focused', formatShortDuration(totalTodaySec)],
      ['Questions', `${todayQuestionsTotal} / ${data.settings.dailyQuestionTarget}`],
      ['Streak', `${analytics.streak} Days`],
      ['Tasks', `${todayTasks.filter((t) => t.completed).length}/${todayTasks.length}`],
    ];
    stats.forEach(([k, v], i) => {
      const x = 48 + i * 220;
      ctx.fillStyle = cardDark ? '#18181b' : '#f4f4f5';
      ctx.fillRect(x, 180, 200, 96);
      ctx.fillStyle = cardDark ? '#a1a1aa' : '#71717a';
      ctx.font = 'bold 13px Inter, sans-serif';
      ctx.fillText(k.toUpperCase(), x + 16, 212);
      ctx.fillStyle = accentHex;
      ctx.font = 'bold 26px Inter, sans-serif';
      ctx.fillText(v, x + 16, 250);
    });

    ctx.fillStyle = cardDark ? '#71717a' : '#71717a';
    ctx.font = 'bold 14px Inter, sans-serif';
    ctx.fillText('30-DAY CONSISTENCY · WINDHUJI', 48, 515);
    return canvas;
  };

  const downloadPng = () => {
    const canvas = renderToCanvas();
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `chaosprep-day-${dayCount}.png`;
    a.click();
  };

  const copyImage = async () => {
    try {
      const canvas = renderToCanvas();
      canvas.toBlob(async (blob) => {
        if (blob && navigator.clipboard && 'write' in navigator.clipboard) {
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
          setCopiedImg(true);
          setTimeout(() => setCopiedImg(false), 1800);
        }
      });
    } catch {
      downloadPng();
    }
  };

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-2xl rounded-[2rem] bg-white dark:bg-[#141417] border border-zinc-200 dark:border-white/10 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-start justify-between px-6 py-4 border-b border-zinc-200 dark:border-white/10">
          <div>
            <h3 className="text-base font-extrabold">Daily Summary</h3>
            <p className="text-xs text-zinc-500">
              Ready for Reddit (Day 1, Day 2...), Discord, and community check-ins
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDailySummaryOpen(false)}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Controls & Card */}
        <div className="p-6 space-y-4 overflow-y-auto">
          <div className="flex flex-wrap items-center gap-3">
            {/* Day Stepper */}
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-xs font-bold">
              <span className="text-zinc-400">Day:</span>
              <button
                type="button"
                onClick={() => setDayCount((d) => Math.max(1, d - 1))}
                className="p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800"
              >
                <Minus className="w-3 h-3" />
              </button>
              <span className="px-1.5">{dayCount}</span>
              <button
                type="button"
                onClick={() => setDayCount((d) => d + 1)}
                className="p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>

            {/* Dark/Light toggle */}
            <div className="flex p-0.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setCardDark(true)}
                className={`px-3 py-1 rounded-lg ${cardDark ? 'bg-zinc-800 text-white' : 'text-zinc-500'}`}
              >
                Dark
              </button>
              <button
                type="button"
                onClick={() => setCardDark(false)}
                className={`px-3 py-1 rounded-lg ${!cardDark ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500'}`}
              >
                Light
              </button>
            </div>

            {/* Accent swatches */}
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-bold text-zinc-400">Accent:</span>
              {ACCENTS.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  title={a.label}
                  onClick={() => setAccentHex(a.hex)}
                  className={`w-5 h-5 rounded-full border-2 transition-transform ${
                    accentHex === a.hex ? 'scale-110 border-white ring-2 ring-zinc-400' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: a.hex }}
                />
              ))}
            </div>

            {/* Anonymous Mode */}
            <label className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer ml-auto">
              <input
                type="checkbox"
                checked={anonymous}
                onChange={(e) => setAnonymous(e.target.checked)}
                className="fancy-checkbox"
              />
              Anonymous Mode
            </label>
          </div>

          <input
            type="text"
            value={reflection}
            onChange={(e) => setReflection(e.target.value)}
            placeholder="Reflection / Target (e.g. Day 1 of 75 Hard study challenge)"
            className="w-full px-4 py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs font-medium focus:outline-none focus:border-brand-500"
          />

          {/* Card Preview */}
          <div
            ref={cardRef}
            className={`rounded-3xl p-6 border transition-colors ${
              cardDark
                ? 'bg-[#09090b] text-zinc-100 border-zinc-800'
                : 'bg-white text-zinc-900 border-zinc-200'
            }`}
          >
            <div className="flex items-center justify-between">
              <div>
                <div
                  className="text-xs font-extrabold uppercase tracking-widest"
                  style={{ color: accentHex }}
                >
                  Day {dayCount} · {logicalToday}
                </div>
                <div className="text-lg font-extrabold mt-0.5">
                  {anonymous ? 'Anonymous Aspirant' : data.settings.displayName}
                </div>
                {reflection && (
                  <p className="text-xs opacity-70 mt-0.5 italic">&ldquo;{reflection}&rdquo;</p>
                )}
              </div>
              <div className="text-right">
                <div className="text-[10px] font-bold uppercase tracking-widest opacity-50">
                  {data.settings.targetExam} {data.settings.targetYear}
                </div>
                <div className="text-xs font-bold mt-0.5" style={{ color: accentHex }}>
                  {analytics.streak}d Streak
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 my-4">
              <div className={`p-3 rounded-2xl ${cardDark ? 'bg-zinc-900' : 'bg-zinc-100'}`}>
                <div className="text-[10px] font-bold uppercase opacity-50">Hours</div>
                <div className="text-lg font-black mt-0.5" style={{ color: accentHex }}>
                  {formatShortDuration(totalTodaySec)}
                </div>
              </div>
              <div className={`p-3 rounded-2xl ${cardDark ? 'bg-zinc-900' : 'bg-zinc-100'}`}>
                <div className="text-[10px] font-bold uppercase opacity-50">Questions</div>
                <div className="text-lg font-black mt-0.5" style={{ color: accentHex }}>
                  {todayQuestionsTotal} / {data.settings.dailyQuestionTarget}
                </div>
              </div>
              <div className={`p-3 rounded-2xl ${cardDark ? 'bg-zinc-900' : 'bg-zinc-100'}`}>
                <div className="text-[10px] font-bold uppercase opacity-50">Tasks</div>
                <div className="text-lg font-black mt-0.5" style={{ color: accentHex }}>
                  {todayTasks.filter((t) => t.completed).length} / {todayTasks.length}
                </div>
              </div>
            </div>

            {/* 30-day mini heatmap */}
            <div className="mb-4">
              <div className="text-[10px] font-bold uppercase tracking-wider opacity-50 mb-1.5">
                30-Day Heatmap
              </div>
              <div className="grid grid-cols-15 gap-1">
                {Array.from({ length: 30 }, (_, i) => {
                  const d = addDaysStr(logicalToday, i - 29);
                  const sec = analytics.byDate[d] || 0;
                  const opacity = sec === 0 ? 0.12 : sec < 3600 ? 0.4 : sec < 10800 ? 0.7 : 1;
                  return (
                    <div
                      key={d}
                      title={`${d}: ${formatShortDuration(sec)}`}
                      className="h-3 rounded-sm"
                      style={{
                        backgroundColor: sec === 0 ? (cardDark ? '#27272a' : '#e4e4e7') : accentHex,
                        opacity: sec === 0 ? 1 : opacity,
                      }}
                    />
                  );
                })}
              </div>
            </div>

            {/* Subject breakdown + Tasks */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className={`p-3 rounded-2xl ${cardDark ? 'bg-zinc-900/70' : 'bg-zinc-50'}`}>
                <div className="text-[10px] font-bold uppercase opacity-50 mb-1.5">
                  Subject Breakdown
                </div>
                {Object.keys(subjectTotals).length === 0 ? (
                  <div className="opacity-50 text-[11px]">No sessions logged today</div>
                ) : (
                  <div className="space-y-1">
                    {Object.entries(subjectTotals).map(([sid, sec]) => {
                      const sub = data.subjects.find((s) => s.id === sid);
                      const pal = SUBJECT_PALETTE[sub?.colorKey || 'blue'];
                      return (
                        <div key={sid} className="flex items-center justify-between">
                          <span className="flex items-center gap-1.5 font-semibold">
                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: pal.hex }} />
                            {sub?.name || sid}
                          </span>
                          <span className="font-bold">{formatShortDuration(sec)}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className={`p-3 rounded-2xl ${cardDark ? 'bg-zinc-900/70' : 'bg-zinc-50'}`}>
                <div className="text-[10px] font-bold uppercase opacity-50 mb-1.5">
                  Today&apos;s Tasks
                </div>
                {todayTasks.length === 0 ? (
                  <div className="opacity-50 text-[11px]">No tasks scheduled</div>
                ) : (
                  <div className="space-y-1 max-h-20 overflow-y-auto">
                    {todayTasks.slice(0, 5).map((t) => (
                      <div key={t.id} className="flex items-center gap-1.5 truncate">
                        <span className={t.completed ? 'line-through opacity-50' : ''}>
                          {t.completed ? '✓' : '○'} {t.title}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-end gap-2 px-6 py-4 border-t border-zinc-200 dark:border-white/10">
          <button
            type="button"
            onClick={copyMarkdown}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 flex items-center gap-1.5"
          >
            {copiedMd ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedMd ? 'Copied!' : 'Copy as Markdown'}
          </button>
          <button
            type="button"
            onClick={copyImage}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 flex items-center gap-1.5"
          >
            {copiedImg ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            Copy Image
          </button>
          <button
            type="button"
            onClick={downloadPng}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-brand-500 hover:bg-brand-600 text-white flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> Download PNG
          </button>
        </div>
      </div>
    </div>
  );
};
