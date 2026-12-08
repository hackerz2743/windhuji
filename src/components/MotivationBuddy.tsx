import React, { useEffect, useState } from 'react';
import { useChaos } from '../store/useChaosStore';
import {
  MOTIVATION_QUOTES,
  MotivationQuote,
  StudyMotivationState,
} from '../data/motivationQuotes';

function pickRandomQuote(
  state: StudyMotivationState,
  excludeText?: string
): MotivationQuote {
  const pool = MOTIVATION_QUOTES.filter((q) => q.state === state);
  const filtered =
    pool.length > 1 && excludeText
      ? pool.filter((q) => q.text !== excludeText)
      : pool;
  return (
    filtered[Math.floor(Math.random() * filtered.length)] || MOTIVATION_QUOTES[0]
  );
}

export const MotivationBuddy: React.FC = () => {
  const { timer } = useChaos();

  const currentState: StudyMotivationState = timer.isRunning
    ? timer.isPaused
      ? 'break'
      : 'studying'
    : 'idle';

  const [quote, setQuote] = useState<MotivationQuote>(() =>
    pickRandomQuote(currentState)
  );
  const [imgFailed, setImgFailed] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  const nextQuote = () => {
    setImgFailed(false);
    setDismissed(false);
    setQuote((prev) => pickRandomQuote(currentState, prev.text));
  };

  // Update quote immediately when user state (studying / break / idle) changes
  useEffect(() => {
    setImgFailed(false);
    setQuote(pickRandomQuote(currentState));
  }, [currentState]);

  // Rotate quote every 15 seconds based on what the user is doing
  useEffect(() => {
    const id = window.setInterval(() => {
      setImgFailed(false);
      setQuote((prev) => pickRandomQuote(currentState, prev.text));
    }, 15_000);
    return () => window.clearInterval(id);
  }, [currentState]);

  return (
    <div
      className={`fixed flex flex-col gap-2 transition-all ${
        timer.zenMode
          ? 'bottom-5 left-1/2 -translate-x-1/2 z-[205] items-center'
          : 'bottom-36 right-5 z-[76] items-end'
      }`}
    >
      {/* Always-Visible Translucent Text-Hugging Quote Above Smiley */}
      {!dismissed && (
        <div className="relative max-w-[280px] sm:max-w-[320px] flex flex-col items-end">
          <button
            type="button"
            onClick={() => setDismissed(true)}
            title="Dismiss quote"
            className="mb-1 w-5 h-5 rounded-full bg-white/50 dark:bg-[#141417]/50 backdrop-blur-md border border-brand-500/30 flex items-center justify-center text-zinc-500 hover:text-zinc-900 dark:hover:text-white text-xs font-bold"
          >
            ×
          </button>
          <button
            type="button"
            onClick={nextQuote}
            title="Tap for another quote"
            style={{
              borderRadius: '26px 14px 24px 18px / 18px 26px 14px 24px',
            }}
            className="text-left px-4 py-2.5 bg-white/60 dark:bg-[#141417]/60 backdrop-blur-xl shadow-lg text-[11px] font-extrabold leading-relaxed text-zinc-900 dark:text-white hover:bg-white/75 dark:hover:bg-[#141417]/75 transition-all"
          >
            {quote.emoji} “{quote.text}”
            {quote.source && (
              <span className="text-brand-500 font-bold"> — {quote.source}</span>
            )}
          </button>
        </div>
      )}

      {/* Alive Doodle Smiley Button */}
      <button
        type="button"
        onClick={nextQuote}
        title="Next Motivation Quote"
        className="w-12 h-12 rounded-full bg-white/90 dark:bg-[#141417]/90 backdrop-blur-md text-brand-500 border-[1.75px] border-brand-500 shadow-[3px_4px_0px_#e11d48] flex items-center justify-center hover:scale-110 active:scale-95 transition-transform animate-float-subtle"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="w-8 h-8"
          aria-label="Smiley Doodle"
        >
          <circle cx="9" cy="9.5" r="1.5" fill="currentColor" />
          <circle cx="15" cy="9.5" r="1.5" fill="currentColor" />
          <path
            d="M7.5 14C8.8 16.3 15.2 16.3 16.5 14"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      </button>
    </div>
  );
};
