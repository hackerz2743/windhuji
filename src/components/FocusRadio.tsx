import React, { useMemo, useState } from 'react';
import {
  Music,
  Pause,
  Play,
  Repeat,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { useChaos } from '../store/useChaosStore';

function parseStreamInput(url: string): { youtubeId?: string; customUrl?: string } {
  const trimmed = url.trim();
  const ytMatch = trimmed.match(
    /(?:(?:music\.)?youtube\.com\/watch\?(?:.*&)?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/live\/)([A-Za-z0-9_-]{6,})/
  );
  if (ytMatch) return { youtubeId: ytMatch[1] };
  const listMatch = trimmed.match(/[?&]list=([A-Za-z0-9_-]{6,})/);
  if (listMatch) {
    return {
      customUrl: `https://www.youtube.com/embed/videoseries?list=${listMatch[1]}&autoplay=1`,
    };
  }
  return { customUrl: trimmed };
}

export const FocusRadio: React.FC = () => {
  const {
    data,
    radioOpen,
    setRadioOpen,
    setKioOpen,
    allRadioStations,
    addCustomStation,
    deleteCustomStation,
  } = useChaos();

  const [activeId, setActiveId] = useState(allRadioStations[0]?.id || 'lofi_girl');
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(50);
  const [loop, setLoop] = useState(true);
  const [category, setCategory] = useState<'all' | 'lofi' | 'electronic' | 'classical' | 'ambient'>('all');
  const [urlInput, setUrlInput] = useState('');

  const activeStation = useMemo(
    () => allRadioStations.find((s) => s.id === activeId) || allRadioStations[0],
    [allRadioStations, activeId]
  );

  const filteredStations = useMemo(
    () =>
      category === 'all'
        ? allRadioStations
        : allRadioStations.filter((s) => s.category === category || s.category === 'custom'),
    [allRadioStations, category]
  );

  if (!data.settings.enableMusicWidget) return null;

  const embedSrc = activeStation?.youtubeId
    ? `https://www.youtube.com/embed/${activeStation.youtubeId}?autoplay=${playing ? 1 : 0}&loop=${
        loop ? 1 : 0
      }&playlist=${activeStation.youtubeId}`
    : activeStation?.customUrl;

  return (
    <>
      {/* Hidden Background Audio Player (stays mounted & playing even when Focus Radio is closed) */}
      {playing && embedSrc && (
        <iframe
          title={activeStation?.name || 'Focus Radio Audio'}
          src={embedSrc}
          className="fixed -left-[9999px] top-0 w-1 h-1 opacity-0 pointer-events-none"
          allow="autoplay; encrypted-media"
        />
      )}

      {radioOpen && (
        <div
          id="music-player-card"
          className="fixed bottom-20 right-5 z-[80] w-[340px] max-w-[calc(100vw-2.5rem)] rounded-3xl bg-white dark:bg-[#141417] border border-zinc-200 dark:border-white/10 shadow-2xl overflow-hidden flex flex-col"
        >
          {/* Header */}
          <div className="px-4 py-3 border-b border-zinc-200 dark:border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-xl bg-brand-500/15 text-brand-500 flex items-center justify-center">
                <Music className="w-3.5 h-3.5" />
              </div>
              <div>
                <div className="text-xs font-extrabold">Focus Radio</div>
                <div className="text-[10px] font-bold text-zinc-400">
                  {playing ? 'Stream Active' : 'Ready to Play'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setRadioOpen(false)}
              title="Close Radio"
              className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Player Bar */}
          <div className="p-4 space-y-3 bg-zinc-50 dark:bg-black/30">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                className="w-9 h-9 rounded-full bg-brand-500 text-white flex items-center justify-center shrink-0 shadow-sm"
              >
                {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
              </button>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-extrabold truncate">{activeStation?.name}</div>
                <div className="text-[10px] text-zinc-400 capitalize">{activeStation?.category}</div>
              </div>
              <button
                type="button"
                onClick={() => setLoop((l) => !l)}
                title="Toggle Loop"
                className={`p-1.5 rounded-lg ${
                  loop ? 'bg-brand-500/15 text-brand-500' : 'text-zinc-400'
                }`}
              >
                <Repeat className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <Volume2 className="w-3.5 h-3.5 text-zinc-400" />
              <input
                type="range"
                min={0}
                max={100}
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                className="flex-1 accent-brand-500"
              />
              <span className="text-[10px] font-bold text-zinc-400 w-7 text-right">
                {volume}%
              </span>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="px-3 pt-3 flex flex-wrap gap-1">
            {(
              [
                ['all', 'All'],
                ['lofi', 'Lofi Beats'],
                ['electronic', 'Electronic'],
                ['classical', 'Classical'],
                ['ambient', 'Ambient'],
              ] as [typeof category, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setCategory(id)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${
                  category === id
                    ? 'bg-brand-500 text-white'
                    : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-500'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Station List */}
          <div className="p-3 space-y-1 max-h-44 overflow-y-auto">
            {filteredStations.map((st) => {
              const active = st.id === activeStation?.id;
              return (
                <div
                  key={st.id}
                  onClick={() => {
                    setActiveId(st.id);
                    setPlaying(true);
                  }}
                  className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs cursor-pointer transition-colors ${
                    active
                      ? 'bg-brand-500/15 text-brand-500 font-bold'
                      : 'hover:bg-zinc-100 dark:hover:bg-white/5 font-medium'
                  }`}
                >
                  <span className="truncate">{st.name}</span>
                  {st.category === 'custom' && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteCustomStation(st.id);
                      }}
                      className="text-zinc-400 hover:text-rose-500"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Custom URL Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!urlInput.trim()) return;
              const parsed = parseStreamInput(urlInput);
              addCustomStation({
                name: 'Custom Stream',
                category: 'custom',
                ...parsed,
              });
              setUrlInput('');
            }}
            className="p-3 border-t border-zinc-200 dark:border-white/10 flex gap-1.5"
          >
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Paste YouTube / YT Music URL..."
              className="flex-1 px-3 py-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-xs"
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-xl bg-brand-500 text-white text-[11px] font-bold"
            >
              Add
            </button>
          </form>
        </div>
      )}

      {/* Floating Toggle Button */}
      <button
        id="music-toggle-btn"
        type="button"
        onClick={() => {
          const next = !radioOpen;
          setRadioOpen(next);
          if (next) setKioOpen(false);
        }}
        title="Toggle Music Player / Focus Radio"
        className={`chaos-fab fixed bottom-5 right-5 z-[75] w-12 h-12 rounded-full border shadow-xl flex items-center justify-center transition-all hover:scale-105 ${
          radioOpen || playing
            ? 'bg-brand-500 text-white border-brand-400'
            : 'bg-white dark:bg-[#18181b] text-zinc-700 dark:text-zinc-200 border-zinc-200 dark:border-white/10'
        }`}
      >
        <Music className="w-5 h-5" />
      </button>
    </>
  );
};
