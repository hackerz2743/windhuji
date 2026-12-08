import React, { useEffect, useState } from 'react';
import { Flame, Trophy, Zap } from 'lucide-react';
import { useChaos } from '../store/useChaosStore';

function formatLiveDuration(totalSeconds: number, isStudying: boolean): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}h ${m}m ${sec}s`;
  if (m > 0 || isStudying) return `${m}m ${sec}s`;
  return `${sec}s`;
}

function formatGap(seconds: number): string {
  const s = Math.max(1, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${sec}s`;
  return `${sec}s`;
}

export const LeaderboardView: React.FC = () => {
  const { peers, myPeerProfile } = useChaos();
  const [nowTick, setNowTick] = useState(Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const ranked = [myPeerProfile, ...(Array.isArray(peers) ? peers : [])]
    .map((p) => {
      const isStudying =
        p.status !== 'idle' && p.status !== 'offline' && p.status !== 'break';
      const liveElapsed =
        isStudying && p.sessionStartedAt
          ? Math.max(
              p.elapsedBaseSeconds || 0,
              Math.floor((nowTick - p.sessionStartedAt) / 1000)
            )
          : 0;
      const totalSec = (p.todayStudySeconds || 0) + liveElapsed;
      return { peer: p, totalSec, isStudying };
    })
    .sort((a, b) => b.totalSec - a.totalSec);

  const leaderSec = ranked[0]?.totalSec || 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-2.5">
            <Trophy className="w-7 h-7 text-amber-500" />
            Live Leaderboard
          </h1>
          <p className="text-xs text-zinc-500 mt-1">
            Updating live every second — overtake the person ahead of you!
          </p>
        </div>
        <div className="px-3.5 py-1.5 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
          Live Race
        </div>
      </div>

      <div className="space-y-3">
        {ranked.map((entry, idx) => {
          const isMe = entry.peer.id === myPeerProfile.id;
          const ahead = idx > 0 ? ranked[idx - 1] : null;
          const gapToAhead = ahead ? Math.max(0, ahead.totalSec - entry.totalSec) : 0;
          const pctOfLeader =
            leaderSec > 0 ? Math.min(100, Math.round((entry.totalSec / leaderSec) * 100)) : 0;

          return (
            <div
              key={entry.peer.id}
              className={`glass-card rounded-3xl p-4 sm:p-5 transition-all ${
                isMe ? 'ring-2 ring-brand-500' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-2xl flex items-center justify-center text-sm font-black shrink-0 ${
                      idx === 0
                        ? 'bg-amber-400 text-zinc-900 shadow-md'
                        : idx === 1
                          ? 'bg-zinc-300 text-zinc-900'
                          : idx === 2
                            ? 'bg-amber-700 text-white'
                            : 'bg-zinc-100 dark:bg-white/10 text-zinc-600 dark:text-zinc-300'
                    }`}
                  >
                    #{idx + 1}
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm sm:text-base font-extrabold truncate">
                        {entry.peer.name}
                      </span>
                      {isMe && (
                        <span className="px-2 py-0.5 rounded-full bg-brand-500 text-white text-[9px] font-black uppercase">
                          You
                        </span>
                      )}
                      {entry.isStudying && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-[9px] font-black uppercase flex items-center gap-1 animate-pulse">
                          <Flame className="w-2.5 h-2.5" /> Studying
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-500 mt-0.5">
                      <span>{entry.peer.statusLabel || 'Idle'}</span>
                      <span>·</span>
                      <span>🔥 {entry.peer.streakDays || 0}d streak</span>
                      {ahead && gapToAhead > 0 && (
                        <>
                          <span>·</span>
                          <span className="text-brand-500 font-extrabold flex items-center gap-0.5">
                            <Zap className="w-3 h-3" /> {formatGap(gapToAhead)} behind #{idx}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="text-base sm:text-lg font-black tabular-nums text-brand-500">
                    {formatLiveDuration(entry.totalSec, entry.isStudying)}
                  </div>
                  <div className="text-[10px] font-bold text-zinc-400">
                    {idx === 0 ? '👑 Leading' : `${pctOfLeader}% of #1`}
                  </div>
                </div>
              </div>

              <div className="mt-3 h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    idx === 0
                      ? 'bg-gradient-to-r from-amber-400 to-rose-500'
                      : 'bg-gradient-to-r from-rose-500 to-purple-500'
                  }`}
                  style={{ width: `${pctOfLeader}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
