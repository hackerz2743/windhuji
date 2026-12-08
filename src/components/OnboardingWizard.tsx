import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BookOpen,
  Clock,
  Crosshair,
  MessageSquare,
  Moon,
  Music,
  Rocket,
  Sparkles,
  Sun,
  Users,
} from 'lucide-react';
import { useChaos } from '../store/useChaosStore';
import { FontId, UserSettings } from '../types/chaosprep';

const STEPS = [
  { id: 1, title: 'Who are you?' },
  { id: 2, title: 'The Ecosystem' },
  { id: 3, title: 'Customization' },
  { id: 4, title: 'Aesthetics' },
  { id: 6, title: 'Join the community!' },
  { id: 7, title: "You're all set." },
];

const FONTS: { id: FontId; label: string; sample: string }[] = [
  { id: 'inter', label: 'Inter (Default)', sample: 'Master the chaos.' },
  { id: 'outfit', label: 'Outfit', sample: 'Master the chaos.' },
  { id: 'roboto', label: 'Roboto', sample: 'Master the chaos.' },
  { id: 'poppins', label: 'Poppins', sample: 'Master the chaos.' },
  { id: 'spacegrotesk', label: 'Space Grotesk', sample: 'Master the chaos.' },
  { id: 'comicsans', label: 'Comic Sans', sample: 'Master the chaos.' },
];

export const OnboardingWizard: React.FC = () => {
  const { data, updateSettings, setAuthModalOpen, authUser } = useChaos();
  const [stepIdx, setStepIdx] = useState(0);
  const currentStep = STEPS[stepIdx];

  const finish = () => updateSettings({ onboarded: true });

  return (
    <div className="fixed inset-0 z-[100] flex bg-zinc-50 dark:bg-[#09090b] text-zinc-900 dark:text-zinc-100">
      {/* Left Painterly Cosmic Orange-Moon Artwork Panel */}
      <div
        className="hidden lg:flex lg:w-[44%] relative overflow-hidden flex-col justify-between p-10 text-white"
        style={{
          background:
            'radial-gradient(circle at 65% 28%, rgba(249,115,22,0.75) 0%, rgba(194,65,12,0.4) 26%, rgba(24,24,27,0.95) 62%, #09090b 100%)',
        }}
      >
        {/* Cosmic Moon Orb */}
        <div
          className="absolute right-[14%] top-[14%] w-52 h-52 rounded-full opacity-80 blur-[1px]"
          style={{
            background:
              'radial-gradient(circle at 35% 35%, #ffedd5 0%, #fb923c 35%, #9a3412 75%, transparent 100%)',
            boxShadow: '0 0 110px 30px rgba(245, 133, 63, 0.35)',
          }}
        />
        <div className="relative z-10 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-brand-500/20 border border-brand-500/40 flex items-center justify-center text-brand-400">
            <Crosshair className="w-4 h-4" />
          </div>
          <span className="font-bold tracking-tight text-base">WINDHUJI</span>
          <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/10 text-zinc-200 border border-white/10">
            Local Mode
          </span>
        </div>

        <div className="relative z-10 space-y-4 max-w-md">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-brand-300 bg-brand-500/15 border border-brand-500/30 px-3 py-1 rounded-full">
            <Sparkles className="w-3 h-3" /> 100% Free · Zero Ads · JEE, NEET++
          </span>
          <h1 className="text-4xl font-extrabold tracking-tight leading-tight">
            Master the chaos.
          </h1>
          <p className="text-sm text-zinc-300 leading-relaxed">
            Your zero-bloat command center for JEE & NEET prep: deep work timers, 81-chapter syllabus matrix, mock analytics, and live peer accountability.
          </p>
        </div>

        <div className="relative z-10 flex items-center justify-between text-xs text-zinc-400 border-t border-white/10 pt-5">
          <span>Step {stepIdx + 1} of {STEPS.length}</span>
          <span>WINDHUJI v2.1.6</span>
        </div>
      </div>

      {/* Right Wizard Form */}
      <div className="flex-1 flex flex-col justify-between p-6 sm:p-12 overflow-y-auto">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 lg:hidden">
            <Crosshair className="w-5 h-5 text-brand-500" />
            <span className="font-bold text-sm">WINDHUJI</span>
          </div>
          <div className="flex items-center gap-1.5 ml-auto">
            {STEPS.map((s, i) => (
              <div
                key={s.id}
                className={`h-1.5 rounded-full transition-all ${
                  i === stepIdx
                    ? 'w-7 bg-brand-500'
                    : i < stepIdx
                      ? 'w-3 bg-brand-500/50'
                      : 'w-3 bg-zinc-200 dark:bg-zinc-800'
                }`}
              />
            ))}
          </div>
          <button
            onClick={finish}
            className="ml-4 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-white transition-colors"
          >
            Skip →
          </button>
        </div>

        <div className="max-w-lg w-full mx-auto my-8 space-y-6">
          {currentStep.id === 1 && (
            <>
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-brand-500 mb-1">
                  Step 1
                </p>
                <h2 className="text-3xl font-extrabold tracking-tight">Who are you?</h2>
                <p className="text-sm text-zinc-500 mt-1">
                  Personalize your study workspace and sign in with Gmail so you appear live on Peers.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="w-full py-3 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-extrabold flex items-center justify-center gap-2 shadow-md hover:-translate-y-0.5 transition-all"
              >
                <span className="w-4 h-4 rounded-full bg-brand-500 text-white text-[10px] font-black flex items-center justify-center">
                  G
                </span>
                {authUser ? `Signed in as ${authUser.email}` : 'Sign in with Google / Gmail'}
              </button>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-1.5">
                    Display Name
                  </label>
                  <input
                    type="text"
                    value={data.settings.displayName}
                    onChange={(e) => updateSettings({ displayName: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm focus:outline-none focus:border-brand-500"
                    placeholder="Aspirant (Local Mode)"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-1.5">
                    Target Exam
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(['JEE Main', 'JEE Advanced', 'NEET', 'Custom'] as UserSettings['targetExam'][]).map(
                      (exam) => (
                        <button
                          key={exam}
                          type="button"
                          onClick={() => updateSettings({ targetExam: exam })}
                          className={`px-3 py-2.5 rounded-xl text-xs font-bold border transition-all ${
                            data.settings.targetExam === exam
                              ? 'bg-brand-500/15 border-brand-500 text-brand-500'
                              : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-zinc-400'
                          }`}
                        >
                          {exam}
                        </button>
                      )
                    )}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-1.5">
                    Target Year
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['2026', '2027', '2028'] as UserSettings['targetYear'][]).map((yr) => (
                      <button
                        key={yr}
                        type="button"
                        onClick={() =>
                          updateSettings({
                            targetYear: yr,
                            examDate: `${yr}-04-04`,
                          })
                        }
                        className={`px-3 py-2.5 rounded-xl text-xs font-bold border transition-all ${
                          data.settings.targetYear === yr
                            ? 'bg-brand-500/15 border-brand-500 text-brand-500'
                            : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-zinc-400'
                        }`}
                      >
                        {yr}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {currentStep.id === 2 && (
            <>
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-brand-500 mb-1">
                  Step 2
                </p>
                <h2 className="text-3xl font-extrabold tracking-tight">The Ecosystem</h2>
                <p className="text-sm text-zinc-500 mt-1">
                  Everything built for serious daily consistency.
                </p>
              </div>
              <div className="space-y-3">
                {[
                  {
                    icon: Clock,
                    title: 'Deep Work Timers (with PiP)',
                    desc: 'Flow State, Pomodoro, Custom timers, Zen Mode & floating Picture-in-Picture.',
                  },
                  {
                    icon: BookOpen,
                    title: 'Syllabus Matrix',
                    desc: '81 JEE chapters with Lectures, DPPs, Revisions, PYQs & topic checklists.',
                  },
                  {
                    icon: BarChart3,
                    title: 'Data Insights',
                    desc: 'Mock trajectory charts, error notebook, daily questions & 30-day momentum.',
                  },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="p-4 rounded-2xl glass-card flex items-start gap-3.5"
                  >
                    <div className="w-10 h-10 rounded-xl bg-brand-500/15 text-brand-500 flex items-center justify-center shrink-0">
                      <item.icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold">{item.title}</h3>
                      <p className="text-xs text-zinc-500 mt-0.5">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {currentStep.id === 3 && (
            <>
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-brand-500 mb-1">
                  Step 3
                </p>
                <h2 className="text-3xl font-extrabold tracking-tight">Customization</h2>
                <p className="text-sm text-zinc-500 mt-1">
                  Tune your defaults — you can change these anytime in Settings.
                </p>
              </div>
              <div className="space-y-3">
                <div className="p-4 rounded-2xl glass-card flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {data.settings.darkMode ? (
                      <Moon className="w-4 h-4 text-brand-500" />
                    ) : (
                      <Sun className="w-4 h-4 text-brand-500" />
                    )}
                    <div>
                      <div className="text-sm font-bold">Appearance Mode</div>
                      <div className="text-xs text-zinc-500">
                        {data.settings.darkMode ? 'Dark Mode' : 'Light Mode'}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateSettings({ darkMode: !data.settings.darkMode })}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold bg-zinc-200 dark:bg-zinc-800"
                  >
                    Switch to {data.settings.darkMode ? 'Light' : 'Dark'}
                  </button>
                </div>

                {[
                  {
                    key: 'showCountdown' as const,
                    label: 'Exam Countdown Banner',
                    desc: 'Show days remaining in the sidebar',
                    icon: Crosshair,
                  },
                  {
                    key: 'enableMusicWidget' as const,
                    label: 'Lofi Music Widget',
                    desc: 'Floating Focus Radio player',
                    icon: Music,
                  },
                  {
                    key: 'enableKioWidget' as const,
                    label: 'Kio — AI Mentor [BETA]',
                    desc: 'BYOK Gemini study coach drawer',
                    icon: MessageSquare,
                  },
                ].map((tog) => (
                  <div
                    key={tog.key}
                    className="p-4 rounded-2xl glass-card flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <tog.icon className="w-4 h-4 text-brand-500" />
                      <div>
                        <div className="text-sm font-bold">{tog.label}</div>
                        <div className="text-xs text-zinc-500">{tog.desc}</div>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={data.settings[tog.key]}
                      onChange={(e) => updateSettings({ [tog.key]: e.target.checked })}
                      className="fancy-checkbox"
                    />
                  </div>
                ))}

                <div className="p-4 rounded-2xl glass-card flex items-center justify-between">
                  <div>
                    <div className="text-sm font-bold">Day Rollover Hour</div>
                    <div className="text-xs text-zinc-500">For late-night study sessions</div>
                  </div>
                  <select
                    value={data.settings.dayRolloverHour}
                    onChange={(e) => updateSettings({ dayRolloverHour: Number(e.target.value) })}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700"
                  >
                    {[0, 1, 2, 3, 4, 5, 6].map((h) => (
                      <option key={h} value={h}>
                        {h === 0 ? '12 AM' : `${h} AM`}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </>
          )}

          {currentStep.id === 4 && (
            <>
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-brand-500 mb-1">
                  Step 4
                </p>
                <h2 className="text-3xl font-extrabold tracking-tight">Aesthetics</h2>
                <p className="text-sm text-zinc-500 mt-1">Choose your workspace typography.</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {FONTS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => updateSettings({ font: f.id })}
                    className={`p-4 rounded-2xl text-left border transition-all ${
                      data.settings.font === f.id
                        ? 'bg-brand-500/15 border-brand-500 text-brand-500'
                        : 'glass-card hover:border-zinc-400'
                    }`}
                  >
                    <div className="text-xs font-bold">{f.label}</div>
                    <div className="text-base font-bold mt-1 text-zinc-900 dark:text-zinc-100">
                      {f.sample}
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}

          {currentStep.id === 6 && (
            <>
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-brand-500 mb-1">
                  Step 5
                </p>
                <h2 className="text-3xl font-extrabold tracking-tight">Join the community!</h2>
                <p className="text-sm text-zinc-500 mt-1">
                  Connect live with study peers, share friend codes, and join accountability squads.
                </p>
              </div>
              <div className="p-5 rounded-2xl glass-card space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-brand-500/15 text-brand-500 flex items-center justify-center">
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold">Your Friend Code</div>
                    <div className="text-xs text-zinc-500">Share with friends for live Peers sync</div>
                  </div>
                </div>
                <div className="px-4 py-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 font-mono text-sm font-bold tracking-widest text-brand-500">
                  {data.settings.myFriendCode}
                </div>
              </div>
            </>
          )}

          {currentStep.id === 7 && (
            <div className="text-center space-y-4 py-6">
              <div className="w-16 h-16 rounded-3xl bg-brand-500/15 text-brand-500 flex items-center justify-center mx-auto">
                <Rocket className="w-8 h-8" />
              </div>
              <h2 className="text-3xl font-extrabold tracking-tight">You&apos;re all set.</h2>
              <p className="text-sm text-zinc-500 max-w-sm mx-auto">
                Your local prep command center is ready. Let&apos;s lock in and make every hour count.
              </p>
              <button
                type="button"
                onClick={finish}
                className="mt-4 inline-flex items-center gap-2 px-8 py-3.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-bold text-sm shadow-lg transition-all active:scale-95"
              >
                <Rocket className="w-4 h-4" /> Let&apos;s Go
              </button>
            </div>
          )}
        </div>

        {/* Footer Nav */}
        <div className="flex items-center justify-between max-w-lg w-full mx-auto pt-4 border-t border-zinc-200 dark:border-zinc-800">
          <button
            type="button"
            disabled={stepIdx === 0}
            onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-zinc-500 hover:text-zinc-900 dark:hover:text-white disabled:opacity-30"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back
          </button>
          {stepIdx < STEPS.length - 1 && (
            <button
              type="button"
              onClick={() => setStepIdx((i) => Math.min(STEPS.length - 1, i + 1))}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:opacity-90"
            >
              Continue <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
