import React from 'react';
import { Bell, Maximize2, Mic, MicOff, Pause, Play, Square, Volume2, X } from 'lucide-react';
import { ChaosProvider, useChaos } from './store/useChaosStore';
import { OnboardingWizard } from './components/OnboardingWizard';
import { Sidebar } from './components/Sidebar';
import { PlannerView } from './components/PlannerView';
import { TargetsView } from './components/TargetsView';
import { TimerView } from './components/TimerView';
import { SyllabusView } from './components/SyllabusView';
import { StatsView } from './components/StatsView';
import { PeersView } from './components/PeersView';
import { SettingsView } from './components/SettingsView';
import { SupportView } from './components/SupportView';
import { AddTaskModal } from './components/AddTaskModal';
import { DailySummaryModal } from './components/DailySummaryModal';
import { AuthModal } from './components/AuthModal';
import { FocusRadio } from './components/FocusRadio';
import { MotivationBuddy } from './components/MotivationBuddy';
import { ResourcesView } from './components/ResourcesView';
import { LeaderboardView } from './components/LeaderboardView';
import { KioMentor } from './components/KioMentor';
import { formatHMS } from './utils/helpers';

const WorkspaceShell: React.FC = () => {
  const {
    data,
    activeView,
    setActiveView,
    nudgeToasts,
    dismissNudgeToast,
    timer,
    startOrResumeTimer,
    pauseTimer,
    saveStoppedSession,
    peers,
    micActive,
    micTargetPeerId,
    speakingPeerIds,
    audioBlocked,
    voiceError,
    toggleMic,
    startPushToTalk,
    stopMic,
    unlockVoiceAudio,
  } = useChaos();

  const activeSubject = data.subjects.find((s) => s.id === timer.selectedSubjectId);
  const speakingPeers = peers.filter(
    (p) => speakingPeerIds.includes(p.id) || Boolean(p.micActive),
  );
  const micTargetPeer = micTargetPeerId
    ? peers.find((p) => p.id === micTargetPeerId) || null
    : null;

  if (!data.settings.onboarded) {
    return (
      <>
        <OnboardingWizard />
        <AuthModal />
      </>
    );
  }

  return (
    <div className="w-full h-full flex flex-col md:flex-row overflow-hidden relative">
      {/* Optional custom wallpaper */}
      {data.settings.backgroundUrl && (
        <div
          className="fixed inset-0 pointer-events-none z-0 bg-cover bg-center"
          style={{
            backgroundImage: `url(${data.settings.backgroundUrl})`,
            opacity: data.settings.backgroundOpacity / 100,
          }}
        />
      )}

      {/* Live Voice Walkie-Talkie Status Strip */}
      {(speakingPeers.length > 0 || audioBlocked || Boolean(voiceError) || micActive) && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[105] flex flex-wrap items-center justify-center gap-2 max-w-[92vw] pointer-events-none">
          {micActive && (
            <button
              type="button"
              onClick={stopMic}
              title="Click to mute mic"
              className="pointer-events-auto px-3 py-1.5 rounded-full bg-brand-500 text-white border-[1.75px] border-rose-700 shadow-[2px_3px_0px_#9f1239] text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 animate-pulse"
            >
              <Mic className="w-3.5 h-3.5" />
              <span>MIC LIVE • {micTargetPeer ? micTargetPeer.name : 'All Online'}</span>
              <X className="w-3 h-3 ml-0.5 opacity-85" />
            </button>
          )}
          {speakingPeers.length > 0 && (
            <div className="pointer-events-auto px-3 py-1.5 rounded-full bg-white dark:bg-[#141417] text-zinc-900 dark:text-white border-[1.75px] border-emerald-500 shadow-[2px_3px_0px_#10b981] text-[11px] font-extrabold flex items-center gap-1.5">
              <Volume2 className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
              <span>
                {speakingPeers.map((p) => p.name).join(', ')}{' '}
                {speakingPeers.length === 1 ? 'is speaking live' : 'are speaking live'}
              </span>
            </div>
          )}
          {audioBlocked && (
            <button
              type="button"
              onClick={unlockVoiceAudio}
              className="pointer-events-auto px-3.5 py-1.5 rounded-full bg-brand-500 text-white border-[1.75px] border-rose-700 shadow-[2px_3px_0px_#9f1239] text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 animate-bounce"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Tap to hear Peer</span>
            </button>
          )}
          {voiceError && (
            <div className="pointer-events-auto px-3 py-1.5 rounded-full bg-rose-950 text-rose-100 border border-rose-500 text-[11px] font-bold">
              {voiceError}
            </div>
          )}
        </div>
      )}

      {/* Nudge Toasts */}
      {nudgeToasts.length > 0 && (
        <div className="fixed top-4 right-4 z-[110] space-y-2 max-w-xs w-full">
          {nudgeToasts.map((n) => (
            <div
              key={n.id}
              className="p-3.5 rounded-2xl bg-[#141417] text-white border border-brand-500 shadow-2xl flex items-start gap-2.5 animate-modal-pop"
            >
              <Bell className="w-4 h-4 text-brand-500 shrink-0 mt-0.5 animate-bounce" />
              <div className="flex-1 text-xs">
                <div className="font-extrabold text-brand-400">
                  Nudge from {n.fromName}
                </div>
                <div className="text-zinc-300 mt-0.5">{n.message}</div>
              </div>
              <button type="button" onClick={() => dismissNudgeToast(n.id)}>
                <X className="w-3.5 h-3.5 text-zinc-400" />
              </button>
            </div>
          ))}
        </div>
      )}

      <Sidebar />

      <main className="flex-1 flex flex-col h-full overflow-hidden relative bg-transparent z-10">
        {/* Sticky Top Mini Live Timer Bar (matches ChaosPrep top bar) */}
        {(timer.isRunning || timer.elapsedSeconds > 0) && activeView !== 'timer' && (
          <div className="px-4 sm:px-6 py-2 border-b border-zinc-200/80 dark:border-white/10 bg-white/85 dark:bg-[#121214]/90 backdrop-blur-md flex items-center justify-between text-xs shrink-0">
            <div className="flex items-center gap-2 font-bold text-zinc-600 dark:text-zinc-300">
              <span className="w-2 h-2 rounded-full bg-brand-500 animate-pulse" />
              <span>{activeSubject?.name || 'Study'}</span>
            </div>
            <div className="text-base font-black tabular-nums text-brand-500 tracking-tight">
              {formatHMS(timer.elapsedSeconds)}
            </div>
            <div className="flex items-center gap-2">
              {timer.isPaused ? (
                <button
                  type="button"
                  onClick={startOrResumeTimer}
                  className="p-1.5 rounded-lg bg-zinc-100 dark:bg-white/10 hover:text-brand-500"
                  title="Resume"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={pauseTimer}
                  className="p-1.5 rounded-lg bg-zinc-100 dark:bg-white/10 hover:text-brand-500"
                  title="Pause"
                >
                  <Pause className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => saveStoppedSession()}
                className="p-1.5 rounded-lg bg-rose-500/15 text-rose-500"
                title="Stop & Save"
              >
                <Square className="w-3 h-3 fill-current" />
              </button>
              <button
                type="button"
                onClick={() => setActiveView('timer')}
                className="px-2 py-1 rounded-lg text-[10px] font-extrabold uppercase tracking-wider text-zinc-500 hover:text-zinc-900 dark:hover:text-white flex items-center gap-1"
              >
                View <Maximize2 className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 flex flex-col justify-between">
          <div key={activeView} className="max-w-7xl w-full mx-auto animate-view-enter">
            {activeView === 'planner' && <PlannerView />}
            {activeView === 'targets' && <TargetsView />}
            {activeView === 'timer' && <TimerView />}
            {activeView === 'syllabus' && <SyllabusView />}
            {activeView === 'resources' && <ResourcesView />}
            {activeView.startsWith('stats-') && <StatsView />}
            {activeView === 'peers' && <PeersView />}
            {activeView === 'leaderboard' && <LeaderboardView />}
            {activeView === 'settings' && <SettingsView />}
            {activeView === 'support' && <SupportView />}
          </div>

          {/* Persistent ChaosPrep Footer */}
          <footer className="max-w-7xl w-full mx-auto mt-12 pt-5 pb-2 md:pr-32 border-t border-zinc-200/60 dark:border-white/5 flex flex-wrap items-center justify-between gap-3 text-[11px] text-zinc-400 font-semibold">
            <div className="flex items-center gap-3">
              <span className="font-extrabold text-zinc-600 dark:text-zinc-300">WINDHUJI</span>
              <span>© 2026 windhuji</span>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => setActiveView('support')}
                className="hover:text-zinc-900 dark:hover:text-white"
              >
                Support
              </button>
              <a href="https://discord.com" target="_blank" rel="noreferrer" className="hover:text-white">
                Discord
              </a>
              <a href="https://youtube.com" target="_blank" rel="noreferrer" className="hover:text-white">
                YouTube
              </a>
              <a href="https://reddit.com" target="_blank" rel="noreferrer" className="hover:text-white">
                Reddit
              </a>
            </div>
          </footer>
        </div>
      </main>

      {/* Global Floating Walkie-Talkie Mic Bar (Available whether Idle or Studying) */}
      <div className="fixed bottom-5 left-4 md:left-[284px] z-[75] flex items-center gap-2">
        <button
          type="button"
          onClick={() => void toggleMic(null)}
          title={micActive ? 'Mute mic' : 'Unmute mic to all online peers'}
          className={`px-3.5 py-2 rounded-full text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all ${
            micActive
              ? 'bg-brand-500 text-white border-[1.75px] border-rose-700 shadow-[3px_4px_0px_#9f1239] animate-pulse'
              : 'bg-white dark:bg-[#141417] text-zinc-900 dark:text-white border-[1.75px] border-brand-500 shadow-[3px_4px_0px_#e11d48] hover:-translate-y-0.5'
          }`}
        >
          {micActive ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5 text-brand-500" />}
          <span>{micActive ? 'Mic Live' : 'Unmute Mic'}</span>
        </button>

        <button
          type="button"
          onMouseDown={() => void startPushToTalk(null)}
          onMouseUp={stopMic}
          onMouseLeave={stopMic}
          onTouchStart={(e) => {
            e.preventDefault();
            void startPushToTalk(null);
          }}
          onTouchEnd={stopMic}
          title="Hold to speak live to all online peers"
          className="px-3 py-2 rounded-full text-[11px] font-extrabold uppercase tracking-wider border-[1.75px] border-zinc-800 dark:border-white/20 bg-zinc-900 text-white shadow-[2px_3px_0px_#e11d48] hover:bg-zinc-800 active:scale-95 select-none transition-all flex items-center gap-1.5"
        >
          <Mic className="w-3 h-3 text-emerald-400" />
          <span>Hold</span>
        </button>
      </div>

      <AddTaskModal />
      <DailySummaryModal />
      <AuthModal />
      <KioMentor />
      <FocusRadio />
      <MotivationBuddy />
    </div>
  );
};

export function App() {
  return (
    <ChaosProvider>
      <WorkspaceShell />
    </ChaosProvider>
  );
}

export default App;
