import React from 'react';
import { Heart, Mail, ShieldCheck, Sparkles } from 'lucide-react';

export const SupportView: React.FC = () => {
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="glass-card rounded-3xl p-8 sm:p-12 text-center space-y-4">
        <div className="w-16 h-16 rounded-3xl bg-brand-500/15 border-2 border-brand-500/30 text-brand-500 flex items-center justify-center mx-auto">
          <Heart className="w-8 h-8 fill-current" />
        </div>
        <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-zinc-900 dark:text-white">
          Made by Bhavishy
        </h1>
        <p className="text-sm text-zinc-500 max-w-md mx-auto">
          WINDHUJI — built for focused study, live peer accountability, and zero distractions.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="glass-card rounded-3xl p-5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-brand-500">
            <Sparkles className="w-4 h-4" /> WINDHUJI
          </div>
          <div className="text-sm font-bold">100% Free & Student-First</div>
          <p className="text-xs text-zinc-500">
            Planner, Targets, Live Timer, Syllabus Tracker, Peers, Walkie-Talkie Mic, and Resources.
          </p>
        </div>

        <div className="glass-card rounded-3xl p-5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-emerald-500">
            <ShieldCheck className="w-4 h-4" /> Privacy & Sync
          </div>
          <div className="text-sm font-bold">Real-Time Cloud Sync</div>
          <p className="text-xs text-zinc-500">
            Your study sessions, tasks, and peer presence sync securely in real time.
          </p>
        </div>
      </div>

      <div className="glass-card rounded-3xl p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs font-bold text-zinc-600 dark:text-zinc-300">
          <Mail className="w-4 h-4 text-brand-500" />
          <span>Questions or feedback?</span>
        </div>
        <span className="text-xs font-extrabold text-brand-500">WINDHUJI · 2026</span>
      </div>
    </div>
  );
};
