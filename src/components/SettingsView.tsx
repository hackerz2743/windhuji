import React, { useRef, useState } from 'react';
import {
  Bot,
  Calendar,
  Database,
  Download,
  Palette,
  Plug,
  Settings as SettingsIcon,
  Shield,
  Sliders,
  Trash2,
  Upload,
} from 'lucide-react';
import { useChaos } from '../store/useChaosStore';
import { SUBJECT_PALETTE } from '../data/syllabus';
import { FontId, SubjectColorKey, ThemeId } from '../types/chaosprep';
import { generateIcs } from '../utils/helpers';

type SettingsTab =
  | 'general'
  | 'appearance'
  | 'subjects'
  | 'kio'
  | 'integrations'
  | 'data';

const THEMES: { id: ThemeId; name: string; color: string }[] = [
  { id: 'default', name: 'Solar Orange', color: '#f5853f' },
  { id: 'matcha', name: 'Zen Matcha', color: '#34a867' },
  { id: 'cobalt', name: 'Midnight Cobalt', color: '#3b82f6' },
  { id: 'crimson', name: 'Crimson', color: '#f43f5e' },
  { id: 'monochrome', name: 'Monochrome', color: '#71717a' },
  { id: 'neumorphism', name: 'Neumorphism', color: '#a1a1aa' },
  { id: 'kawaii', name: 'Sakura Pink', color: '#ec4899' },
];

const FONTS: { id: FontId; label: string }[] = [
  { id: 'inter', label: 'Inter (Default)' },
  { id: 'outfit', label: 'Outfit' },
  { id: 'roboto', label: 'Roboto' },
  { id: 'poppins', label: 'Poppins' },
  { id: 'spacegrotesk', label: 'Space Grotesk' },
  { id: 'comicsans', label: 'Comic Sans' },
];

export const SettingsView: React.FC = () => {
  const {
    data,
    updateSettings,
    addSubject,
    deleteSubject,
    importAllData,
    resetAllData,
    authUser,
    setAuthModalOpen,
    firebaseConfigured,
    syncCloudNow,
  } = useChaos();

  const [tab, setTab] = useState<SettingsTab>('general');
  const [newSubjName, setNewSubjName] = useState('');
  const [newSubjShort, setNewSubjShort] = useState('');
  const [newSubjColor, setNewSubjColor] = useState<SubjectColorKey>('teal');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chaosprep-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  };

  const exportIcs = () => {
    const ics = generateIcs(data.tasks);
    const blob = new Blob([ics], { type: 'text/calendar' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'chaosprep-tasks.ics';
    a.click();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight flex items-center gap-2">
          <SettingsIcon className="w-6 h-6 text-brand-500" /> Settings
        </h1>
        <p className="text-xs text-zinc-500 mt-1">
          Customize your exam target, theme, subjects, AI mentor, and account data.
        </p>
      </div>

      {/* Top Cloud / Account Sync Banner */}
      <div className="glass-card rounded-3xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-11 h-11 rounded-2xl bg-brand-500/15 border border-brand-500/30 flex items-center justify-center text-brand-500">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-extrabold">
                {authUser
                  ? `Signed in: ${authUser.displayName}`
                  : 'Local Storage Mode Active'}
              </h3>
              <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-brand-500/15 text-brand-500">
                {authUser ? 'CLOUD SYNC ACTIVE' : 'GUEST MODE'}
              </span>
            </div>
            <p className="text-xs text-zinc-500 mt-0.5 max-w-xl">
              {authUser
                ? `Connected with ${authUser.email}. Live Peers sync via Friend Code (${data.settings.myFriendCode}).`
                : 'Sign in with Google / Gmail to back up your prep across devices and study live with Peers.'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {firebaseConfigured && authUser && authUser.provider !== 'local-gmail' && (
            <button
              type="button"
              onClick={() => syncCloudNow()}
              className="px-4 py-2.5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-bold shadow-md"
            >
              Sync Now
            </button>
          )}
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold shadow-md"
          >
            {authUser ? 'Manage Account' : 'Sync Prep with Google'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-5">
        {/* Left Navigation */}
        <div className="glass-card rounded-3xl p-3 space-y-4 h-fit">
          <div className="space-y-1">
            <div className="px-3 pt-1 text-[10px] font-bold uppercase tracking-widest text-zinc-400">
              Preferences
            </div>
            {(
              [
                ['general', 'General & Exam', Sliders],
                ['appearance', 'Appearance', Palette],
                ['subjects', 'Subjects & Tags', Calendar],
              ] as [SettingsTab, string, React.ElementType][]
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition-colors ${
                  tab === id
                    ? 'bg-brand-500 text-white shadow-sm'
                    : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </button>
            ))}
          </div>

          <div className="space-y-1">
            <div className="px-3 pt-1 text-[10px] font-bold uppercase tracking-widest text-zinc-400">
              Intelligence &amp; Apps
            </div>
            {(
              [
                ['kio', 'Kio AI Mentor', Bot],
                ['integrations', 'Integrations', Plug],
              ] as [SettingsTab, string, React.ElementType][]
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition-colors ${
                  tab === id
                    ? 'bg-brand-500 text-white shadow-sm'
                    : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </button>
            ))}
          </div>

          <div className="space-y-1">
            <div className="px-3 pt-1 text-[10px] font-bold uppercase tracking-widest text-zinc-400">
              System
            </div>
            <button
              type="button"
              onClick={() => setTab('data')}
              className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition-colors ${
                tab === 'data'
                  ? 'bg-brand-500 text-white shadow-sm'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              <Database className="w-4 h-4" />
              Data, Updates &amp; Account
            </button>
          </div>
        </div>

        {/* Right Panel */}
        <div className="space-y-4">
          {tab === 'general' && (
            <div className="glass-card rounded-3xl p-6 space-y-4 text-xs">
              <h3 className="text-base font-extrabold">General &amp; Exam</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">
                    Display Name
                  </label>
                  <input
                    type="text"
                    value={data.settings.displayName}
                    onChange={(e) => updateSettings({ displayName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 font-bold"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">
                    Target Exam
                  </label>
                  <select
                    value={data.settings.targetExam}
                    onChange={(e) =>
                      updateSettings({
                        targetExam: e.target.value as typeof data.settings.targetExam,
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 font-bold"
                  >
                    <option value="JEE Main">JEE Main</option>
                    <option value="JEE Advanced">JEE Advanced</option>
                    <option value="NEET">NEET</option>
                    <option value="Custom">Custom</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">
                    Target Session
                  </label>
                  <select
                    value={data.settings.targetSession}
                    onChange={(e) =>
                      updateSettings({
                        targetSession: e.target.value as typeof data.settings.targetSession,
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 font-bold"
                  >
                    <option value="Jan">Jan Attempt</option>
                    <option value="April">April Attempt</option>
                    <option value="Exact Date">Exact Shift Date</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">
                    Exam Date (Countdown)
                  </label>
                  <input
                    type="date"
                    value={data.settings.examDate}
                    onChange={(e) => updateSettings({ examDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 font-bold"
                  />
                </div>
              </div>

              <div className="space-y-2.5 pt-2">
                <label className="flex items-center justify-between p-3 rounded-xl bg-zinc-100 dark:bg-zinc-900">
                  <span className="font-bold">Show Exam Countdown in Sidebar</span>
                  <input
                    type="checkbox"
                    checked={data.settings.showCountdown}
                    onChange={(e) => updateSettings({ showCountdown: e.target.checked })}
                    className="fancy-checkbox"
                  />
                </label>
                <label className="flex items-center justify-between p-3 rounded-xl bg-zinc-100 dark:bg-zinc-900">
                  <span className="font-bold">Focus Radio Widget</span>
                  <input
                    type="checkbox"
                    checked={data.settings.enableMusicWidget}
                    onChange={(e) => updateSettings({ enableMusicWidget: e.target.checked })}
                    className="fancy-checkbox"
                  />
                </label>
                <label className="flex items-center justify-between p-3 rounded-xl bg-zinc-100 dark:bg-zinc-900">
                  <span className="font-bold">Day Rollover Time</span>
                  <select
                    value={data.settings.dayRolloverHour}
                    onChange={(e) => updateSettings({ dayRolloverHour: Number(e.target.value) })}
                    className="px-3 py-1 rounded-lg bg-white dark:bg-zinc-800 font-bold"
                  >
                    {[0, 1, 2, 3, 4, 5, 6].map((h) => (
                      <option key={h} value={h}>
                        {h === 0 ? '12 AM' : `${h} AM`}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
          )}

          {tab === 'appearance' && (
            <div className="glass-card rounded-3xl p-6 space-y-5 text-xs">
              <h3 className="text-base font-extrabold">Appearance</h3>
              <label className="flex items-center justify-between p-3.5 rounded-2xl bg-zinc-100 dark:bg-zinc-900">
                <span className="font-bold">Dark Mode</span>
                <input
                  type="checkbox"
                  checked={data.settings.darkMode}
                  onChange={(e) => updateSettings({ darkMode: e.target.checked })}
                  className="fancy-checkbox"
                />
              </label>

              <div>
                <div className="text-[10px] font-bold uppercase text-zinc-400 mb-2">
                  App Accent Theme
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => updateSettings({ theme: t.id })}
                      className={`p-3 rounded-2xl border text-left flex items-center gap-2 font-bold ${
                        data.settings.theme === t.id
                          ? 'border-brand-500 bg-brand-500/10'
                          : 'bg-zinc-100 dark:bg-zinc-900 border-transparent'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full shrink-0"
                        style={{ backgroundColor: t.color }}
                      />
                      <span className="truncate">{t.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[10px] font-bold uppercase text-zinc-400 mb-2">
                  Font Theme
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {FONTS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => updateSettings({ font: f.id })}
                      className={`p-3 rounded-xl border font-bold text-left ${
                        data.settings.font === f.id
                          ? 'border-brand-500 bg-brand-500/10 text-brand-500'
                          : 'bg-zinc-100 dark:bg-zinc-900 border-transparent'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">
                    Background Wallpaper URL
                  </label>
                  <input
                    type="url"
                    value={data.settings.backgroundUrl}
                    onChange={(e) => updateSettings({ backgroundUrl: e.target.value })}
                    placeholder="https://..."
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-900"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">
                    Countdown Banner Image URL
                  </label>
                  <input
                    type="url"
                    value={data.settings.countdownBannerUrl}
                    onChange={(e) => updateSettings({ countdownBannerUrl: e.target.value })}
                    placeholder="https://..."
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-900"
                  />
                </div>
              </div>
            </div>
          )}

          {tab === 'subjects' && (
            <div className="glass-card rounded-3xl p-6 space-y-4 text-xs">
              <h3 className="text-base font-extrabold">Subjects &amp; Tags</h3>
              <div className="space-y-2">
                {data.subjects.map((sub) => {
                  const pal = SUBJECT_PALETTE[sub.colorKey] || SUBJECT_PALETTE.blue;
                  return (
                    <div
                      key={sub.id}
                      className="flex items-center justify-between p-3 rounded-2xl bg-zinc-100 dark:bg-zinc-900"
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: pal.hex }}
                        />
                        <span className="font-extrabold">{sub.name}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-white dark:bg-zinc-800 font-bold">
                          {sub.short}
                        </span>
                      </div>
                      {!sub.isDefault && (
                        <button
                          type="button"
                          onClick={() => deleteSubject(sub.id)}
                          className="text-rose-500 hover:underline font-bold"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                <input
                  type="text"
                  value={newSubjName}
                  onChange={(e) => setNewSubjName(e.target.value)}
                  placeholder="New Subject Name"
                  className="flex-1 min-w-[140px] px-3 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-900 font-bold"
                />
                <input
                  type="text"
                  value={newSubjShort}
                  onChange={(e) => setNewSubjShort(e.target.value)}
                  placeholder="TAG"
                  className="w-20 px-3 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-900 font-bold"
                />
                <select
                  value={newSubjColor}
                  onChange={(e) => setNewSubjColor(e.target.value as SubjectColorKey)}
                  className="px-3 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-900 font-bold"
                >
                  {Object.keys(SUBJECT_PALETTE).map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    if (!newSubjName.trim()) return;
                    addSubject(
                      newSubjName.trim(),
                      newSubjShort.trim() || newSubjName.slice(0, 4),
                      newSubjColor
                    );
                    setNewSubjName('');
                    setNewSubjShort('');
                  }}
                  className="px-4 py-2 rounded-xl bg-brand-500 text-white font-bold"
                >
                  Add Subject
                </button>
              </div>
            </div>
          )}

          {tab === 'kio' && (
            <div className="glass-card rounded-3xl p-6 space-y-4 text-xs">
              <h3 className="text-base font-extrabold">Kio AI Mentor</h3>
              <label className="flex items-center justify-between p-3 rounded-xl bg-zinc-100 dark:bg-zinc-900">
                <span className="font-bold">Enable Kio Floating Widget</span>
                <input
                  type="checkbox"
                  checked={data.settings.enableKioWidget}
                  onChange={(e) => updateSettings({ enableKioWidget: e.target.checked })}
                  className="fancy-checkbox"
                />
              </label>
              <div>
                <label className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">
                  Gemini API Key (BYOK — saved locally)
                </label>
                <input
                  type="password"
                  value={data.settings.kioApiKey}
                  onChange={(e) => updateSettings({ kioApiKey: e.target.value })}
                  placeholder="AIza..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 font-mono"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">
                  Custom Instructions / About Me
                </label>
                <textarea
                  rows={3}
                  value={data.settings.kioCustomInstructions}
                  onChange={(e) => updateSettings({ kioCustomInstructions: e.target.value })}
                  placeholder="Tell Kio your weak subjects, daily schedule, or coaching style..."
                  className="w-full p-3 rounded-xl bg-zinc-100 dark:bg-zinc-900"
                />
              </div>
            </div>
          )}

          {tab === 'integrations' && (
            <div className="glass-card rounded-3xl p-6 space-y-4 text-xs">
              <h3 className="text-base font-extrabold">Integrations</h3>
              <div className="p-4 rounded-2xl bg-zinc-100 dark:bg-zinc-900 space-y-2">
                <div className="font-extrabold text-sm">Google Account &amp; Cloud Sync</div>
                <p className="text-zinc-500">
                  {authUser
                    ? `Signed in as ${authUser.email}. Your study tasks, syllabus, and timer sessions sync automatically.`
                    : 'Sign in with Google to enable cross-device sync and live Peer accountability.'}
                </p>
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="px-4 py-2 rounded-xl bg-brand-500 text-white font-bold"
                >
                  {authUser ? 'Manage Account' : 'Sign in with Google'}
                </button>
              </div>
              <div className="p-4 rounded-2xl bg-zinc-100 dark:bg-zinc-900 space-y-2">
                <div className="font-extrabold text-sm">Live Peer Sync Code</div>
                <p className="text-zinc-500">
                  Share this Friend Code with your study buddy so they can pair with your live timer &amp; tasks on the Peers tab.
                </p>
                <div className="font-mono font-black text-base text-brand-500">
                  {data.settings.myFriendCode}
                </div>
              </div>
            </div>
          )}

          {tab === 'data' && (
            <div className="space-y-4 text-xs">
              <div className="glass-card rounded-3xl p-6 space-y-3">
                <h3 className="text-base font-extrabold">Backup &amp; Export</h3>
                <p className="text-zinc-500">
                  Download JSON backups, restore data, or export tasks to your calendar.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={exportJson}
                    className="px-4 py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 font-bold flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" /> Export Data
                  </button>
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="px-4 py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 font-bold flex items-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" /> Import Data
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".json"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        if (typeof reader.result === 'string') {
                          importAllData(reader.result);
                        }
                      };
                      reader.readAsText(f);
                    }}
                  />
                  <button
                    type="button"
                    onClick={exportIcs}
                    className="px-4 py-2.5 rounded-xl bg-brand-500/15 text-brand-500 font-bold flex items-center gap-1.5"
                  >
                    <Calendar className="w-3.5 h-3.5" /> Export ICS
                  </button>
                </div>
              </div>

              <div className="glass-card rounded-3xl p-6 space-y-3">
                <h3 className="text-base font-extrabold">App Updates</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-zinc-100 dark:bg-zinc-900">
                    <div className="text-[10px] font-bold uppercase text-zinc-400">
                      Current Version
                    </div>
                    <div className="font-black text-sm mt-0.5">v2.1.6</div>
                  </div>
                  <div className="p-3 rounded-xl bg-zinc-100 dark:bg-zinc-900">
                    <div className="text-[10px] font-bold uppercase text-zinc-400">
                      Release Channel
                    </div>
                    <div className="font-black text-sm mt-0.5 text-emerald-500">stable</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm('Reset ALL local data? This cannot be undone.')) {
                      resetAllData();
                    }
                  }}
                  className="px-4 py-2.5 rounded-xl bg-rose-500/15 text-rose-500 font-bold flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Reset All My Data
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
