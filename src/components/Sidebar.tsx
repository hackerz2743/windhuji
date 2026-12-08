import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Calendar,
  ChevronDown,
  ChevronRight,
  Clock,
  Crosshair,
  Heart,
  LogIn,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Settings,
  Target,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { useChaos } from '../store/useChaosStore';
import { NavView } from '../types/chaosprep';
import { formatTime12h, getDaysRemaining } from '../utils/helpers';

export const Sidebar: React.FC = () => {
  const {
    data,
    activeView,
    setActiveView,
    sidebarCollapsed,
    setSidebarCollapsed,
    openAddTaskModal,
    peers,
    timer,
    wsConnected,
    authUser,
    setAuthModalOpen,
    firebaseConfigured,
  } = useChaos();

  const [now, setNow] = useState(() => new Date());
  const [statsExpanded, setStatsExpanded] = useState(
    activeView.startsWith('stats-')
  );
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 15000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (activeView.startsWith('stats-')) setStatsExpanded(true);
  }, [activeView]);

  const daysRemaining = getDaysRemaining(data.settings.examDate);
  const focusingPeersCount = peers.filter(
    (p) => p.status === 'flow' || p.status === 'pomodoro' || p.status === 'mock' || p.status === 'exam'
  ).length;

  const navBtnClass = (isActive: boolean) =>
    `w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all duration-150 ease-out border flex items-center gap-3 active:scale-[0.98] hover:translate-x-0.5 transform-gpu group ${
      isActive
        ? 'border-brand-500/40 bg-brand-500/12 text-brand-500 dark:text-brand-400 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]'
        : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-white/[0.04]'
    }`;

  const go = (v: NavView) => {
    setActiveView(v);
    setMobileOpen(false);
  };

  const renderNavBody = (collapsed: boolean) => (
    <div className="flex flex-col h-full justify-between p-4 select-none">
      <div className="space-y-4">
        {/* Header Brand */}
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-brand-500/15 border border-brand-500/30 flex items-center justify-center text-brand-500 shrink-0">
              <Crosshair className="w-4 h-4" />
            </div>
            {!collapsed && (
              <span className="font-extrabold text-sm tracking-tight text-zinc-900 dark:text-white truncate">
                WINDHUJI
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            title="Toggle Sidebar"
            className="hidden md:flex p-1.5 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/5"
          >
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="md:hidden p-1.5 rounded-lg text-zinc-400"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Countdown Banner */}
        {!collapsed && data.settings.showCountdown && (
          <div
            className="chaos-countdown-card relative rounded-2xl overflow-hidden px-4 py-3.5 border border-white/10 shadow-lg transition-transform duration-200 hover:-translate-y-0.5"
            style={{
              backgroundImage: data.settings.countdownBannerUrl
                ? `linear-gradient(to right, rgba(9,9,11,0.8), rgba(9,9,11,0.45)), url(${data.settings.countdownBannerUrl})`
                : 'radial-gradient(circle at 80% 30%, rgba(168,85,247,0.48), rgba(59,130,246,0.22) 45%, #0f0f15 90%)',
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          >
            <div className="flex items-center gap-3">
              <span className="text-3xl font-black tracking-tight text-white leading-none">
                {daysRemaining}
              </span>
              <div className="text-[10px] font-extrabold tracking-widest uppercase text-zinc-200 leading-tight">
                <div>DAYS</div>
                <div>REMAINING</div>
              </div>
            </div>
          </div>
        )}

        {/* WORKSPACE */}
        <div className="space-y-1">
          {!collapsed && (
            <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-zinc-400 dark:text-zinc-500">
              Workspace
            </div>
          )}

          <button type="button" onClick={() => go('planner')} className={navBtnClass(activeView === 'planner')}>
            <Calendar className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Planner</span>}
          </button>

          <button type="button" onClick={() => go('targets')} className={navBtnClass(activeView === 'targets')}>
            <Target className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Targets</span>}
          </button>

          <button type="button" onClick={() => go('timer')} className={navBtnClass(activeView === 'timer')}>
            <Clock className="w-4 h-4 shrink-0" />
            {!collapsed && (
              <span className="flex-1 flex items-center justify-between">
                <span>Timer</span>
                {timer.isRunning && !timer.isPaused && (
                  <span className="w-2 h-2 rounded-full bg-brand-500 animate-pulse" />
                )}
              </span>
            )}
          </button>

          <button type="button" onClick={() => go('syllabus')} className={navBtnClass(activeView === 'syllabus')}>
            <BookOpen className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Syllabus</span>}
          </button>

          <button type="button" onClick={() => go('resources')} className={navBtnClass(activeView === 'resources')}>
            <BookOpen className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Resources</span>}
          </button>

          {/* Stats with collapsible submenu */}
          <div>
            <button
              type="button"
              onClick={() => {
                if (collapsed) {
                  go('stats-mocks');
                } else {
                  setStatsExpanded((v) => !v);
                  if (!activeView.startsWith('stats-')) go('stats-mocks');
                }
              }}
              className={navBtnClass(activeView.startsWith('stats-'))}
            >
              <BarChart3 className="w-4 h-4 shrink-0" />
              {!collapsed && (
                <span className="flex-1 flex items-center justify-between">
                  <span>Stats</span>
                  {statsExpanded ? (
                    <ChevronDown className="w-3.5 h-3.5 opacity-60" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                  )}
                </span>
              )}
            </button>
            {!collapsed && statsExpanded && (
              <div className="mt-1 ml-4 pl-3 border-l border-zinc-200 dark:border-zinc-800 space-y-0.5">
                <div className="px-2 py-1 text-[9px] font-bold uppercase tracking-widest text-zinc-400">
                  Stats Analytics
                </div>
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
                    onClick={() => go(v)}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors ${
                      activeView === v
                        ? 'text-brand-500 bg-brand-500/10'
                        : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* COMMUNITY — Peers only (everyone who joins gets Peers) */}
        <div className="space-y-1 pt-2">
          {!collapsed && (
            <div className="px-3 pb-1 flex items-center justify-between text-[10px] font-bold uppercase tracking-widest text-zinc-400 dark:text-zinc-500">
              <span>Community</span>
              {(wsConnected || firebaseConfigured) && (
                <span className="inline-flex items-center gap-1 text-[9px] text-emerald-500">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  LIVE
                </span>
              )}
            </div>
          )}

          <button type="button" onClick={() => go('peers')} className={navBtnClass(activeView === 'peers')}>
            <Users className="w-4 h-4 shrink-0" />
            {!collapsed && (
              <span className="flex-1 flex items-center justify-between">
                <span>Peers</span>
                {focusingPeersCount > 0 && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 font-bold">
                    {focusingPeersCount}
                  </span>
                )}
              </span>
            )}
          </button>

          <button type="button" onClick={() => go('leaderboard')} className={navBtnClass(activeView === 'leaderboard')}>
            <Trophy className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Leaderboard</span>}
          </button>
        </div>
      </div>

      {/* Bottom Utility + Account + Clock + Add Task */}
      <div className="space-y-3 pt-4 border-t border-zinc-200/70 dark:border-white/5">
        {!collapsed && (
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="w-full px-3 py-2 rounded-xl bg-zinc-100 dark:bg-white/5 hover:bg-zinc-200 dark:hover:bg-white/10 flex items-center gap-2.5 text-left transition-colors"
          >
            {authUser?.photoURL ? (
              <img
                src={authUser.photoURL}
                alt={authUser.displayName}
                className="w-6 h-6 rounded-full object-cover shrink-0"
              />
            ) : (
              <div className="w-6 h-6 rounded-full bg-brand-500/20 text-brand-500 flex items-center justify-center shrink-0">
                {authUser ? (
                  <span className="text-[10px] font-black">
                    {authUser.displayName.slice(0, 1).toUpperCase()}
                  </span>
                ) : (
                  <LogIn className="w-3 h-3" />
                )}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-extrabold truncate">
                {authUser ? authUser.displayName : 'Sign in with Gmail'}
              </div>
              <div className="text-[9px] text-zinc-400 truncate">
                {authUser ? authUser.email : 'Sync peers & cloud backup'}
              </div>
            </div>
          </button>
        )}

        {!collapsed ? (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => go('settings')}
              className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-colors ${
                activeView === 'settings'
                  ? 'bg-brand-500/15 border-brand-500/30 text-brand-500'
                  : 'bg-zinc-100 dark:bg-white/5 border-transparent text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-white/10'
              }`}
            >
              <Settings className="w-3.5 h-3.5" /> Settings
            </button>
            <button
              type="button"
              onClick={() => go('support')}
              className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-colors ${
                activeView === 'support'
                  ? 'bg-brand-500/15 border-brand-500/30 text-brand-500'
                  : 'bg-zinc-100 dark:bg-white/5 border-transparent text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-white/10'
              }`}
            >
              <Heart className="w-3.5 h-3.5 text-rose-500" /> Support
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => go('settings')}
              className="p-2.5 rounded-xl flex justify-center text-zinc-400 hover:text-white hover:bg-white/5"
            >
              <Settings className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => go('support')}
              className="p-2.5 rounded-xl flex justify-center text-rose-400 hover:bg-white/5"
            >
              <Heart className="w-4 h-4" />
            </button>
          </div>
        )}

        {!collapsed && (
          <div className="text-center text-[11px] font-bold tracking-wider text-zinc-400">
            {formatTime12h(now)}
          </div>
        )}

        <button
          type="button"
          onClick={() => openAddTaskModal()}
          className="relative w-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 font-extrabold py-3 rounded-xl transition-all active:scale-95 flex items-center justify-center gap-2 hover:-translate-y-0.5 text-xs shadow-[0_0_25px_rgba(255,255,255,0.16)]"
        >
          <Plus className="w-4 h-4 text-brand-500" />
          {!collapsed && <span>Add Task</span>}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Top Bar */}
      <div className="md:hidden flex items-center justify-between px-4 py-3 border-b border-zinc-200 dark:border-white/10 bg-white/90 dark:bg-[#121214]/95 backdrop-blur-xl z-40">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="p-1.5 rounded-lg bg-zinc-100 dark:bg-white/5"
          >
            <Menu className="w-5 h-5" />
          </button>
          <Crosshair className="w-4 h-4 text-brand-500" />
          <span className="font-extrabold text-sm">WINDHUJI</span>
        </div>
        <button
          type="button"
          onClick={() => openAddTaskModal()}
          className="px-3 py-1.5 rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-bold flex items-center gap-1"
        >
          <Plus className="w-3.5 h-3.5" /> Add Task
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-[260px] bg-white dark:bg-[#121214] h-full z-10 overflow-y-auto">
            {renderNavBody(false)}
          </aside>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside
        id="desktop-sidebar"
        className={`hidden md:flex ${
          sidebarCollapsed ? 'w-[74px]' : 'w-[260px]'
        } bg-white/90 dark:bg-[#121214]/95 backdrop-blur-2xl border-r border-zinc-200/80 dark:border-white/10 flex-col shrink-0 z-[50] relative h-full transition-all duration-200 overflow-y-auto`}
      >
        {renderNavBody(sidebarCollapsed)}
      </aside>
    </>
  );
};
