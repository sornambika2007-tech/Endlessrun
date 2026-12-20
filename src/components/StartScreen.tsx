import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Coins, Play, Trophy, Volume2, VolumeX } from 'lucide-react';
import { useState } from 'react';
import type { HudSnapshot } from '../game/types';

interface StartScreenProps {
  hud: HudSnapshot;
  onPlay: () => void;
  onToggleMute: () => void;
}

export function StartScreen({ hud, onPlay, onToggleMute }: StartScreenProps) {
  const [showInstructions, setShowInstructions] = useState(false);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-5 sm:p-8">
      {/* Top row: subtle audio toggle + clean high score readout */}
      <div className="flex items-start justify-between gap-4">
        <div
          className="pointer-events-auto flex items-center gap-4 rounded-xl border border-white/15 px-4 py-2.5 text-white shadow-lg"
          style={{ backgroundColor: 'rgba(12, 22, 38, 0.78)' }}
        >
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-[#ffb800]" />
            <span className="text-xs font-medium text-slate-300">Best</span>
            <span className="font-hud text-base font-bold text-white">
              {hud.highScore.toLocaleString()}
            </span>
          </div>
          <span className="text-white/25" aria-hidden="true">
            ·
          </span>
          <div className="flex items-center gap-1.5">
            <Coins className="h-4 w-4 text-[#ffb800]" />
            <span className="font-hud text-base font-bold text-white">
              {hud.totalCoins.toLocaleString()}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
          className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 text-white shadow-lg transition hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffb800]"
          style={{ backgroundColor: 'rgba(12, 22, 38, 0.78)' }}
        >
          {hud.muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
        </button>
      </div>

      {/* Upper-center title banner floating over sky (leaving hero runner unobstructed below) */}
      <div className="mt-2 flex flex-col items-center text-center sm:mt-0">
        <h1
          className="animate-float-title text-balance text-5xl font-extrabold tracking-tight text-white sm:text-7xl"
          style={{
            textShadow: '0 6px 24px rgba(12, 22, 38, 0.55), 0 2px 0 rgba(13, 91, 217, 0.9)',
          }}
        >
          Metro Rush <span className="text-[#ffb800]">Adventure</span>
        </h1>
      </div>

      {/* Bottom centered action dock */}
      <div className="flex flex-col items-center gap-3 pb-2 sm:pb-4">
        {showInstructions && (
          <div
            className="pointer-events-auto animate-pop-in w-full max-w-lg rounded-2xl border border-white/15 p-5 text-white shadow-2xl"
            style={{ backgroundColor: 'rgba(12, 22, 38, 0.9)' }}
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold">How to Play</h2>
              <button
                type="button"
                onClick={() => setShowInstructions(false)}
                className="text-xs font-semibold text-slate-300 transition hover:text-white"
              >
                Close
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm text-slate-200 sm:grid-cols-4">
              <div className="flex flex-col items-center gap-1.5 rounded-xl bg-white/5 p-3 text-center">
                <ArrowLeft className="h-5 w-5 text-[#38bdf8]" />
                <span className="font-semibold">Left / A</span>
                <span className="text-xs text-slate-400">Swipe left</span>
              </div>
              <div className="flex flex-col items-center gap-1.5 rounded-xl bg-white/5 p-3 text-center">
                <ArrowRight className="h-5 w-5 text-[#38bdf8]" />
                <span className="font-semibold">Right / D</span>
                <span className="text-xs text-slate-400">Swipe right</span>
              </div>
              <div className="flex flex-col items-center gap-1.5 rounded-xl bg-white/5 p-3 text-center">
                <ArrowUp className="h-5 w-5 text-[#00c4a7]" />
                <span className="font-semibold">Up / Space</span>
                <span className="text-xs text-slate-400">Jump barriers</span>
              </div>
              <div className="flex flex-col items-center gap-1.5 rounded-xl bg-white/5 p-3 text-center">
                <ArrowDown className="h-5 w-5 text-[#ff5a36]" />
                <span className="font-semibold">Down / S</span>
                <span className="text-xs text-slate-400">Slide under</span>
              </div>
            </div>
            <p className="mt-3 text-center text-xs text-slate-300">
              Ride ramps onto train roofs, collect gold coins, and grab magnets, shields, super jumps, speed boosts, and 2x multipliers.
            </p>
          </div>
        )}

        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onPlay}
            className="flex min-h-[54px] items-center gap-2.5 rounded-2xl bg-[#ff5a36] px-10 py-3.5 text-lg font-bold text-white shadow-xl transition hover:scale-[1.03] hover:bg-[#ff6d4d] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffb800] whitespace-nowrap shrink-0"
            style={{ boxShadow: '0 8px 28px rgba(255, 90, 54, 0.45)' }}
          >
            <Play className="h-5 w-5 fill-current" />
            Play
          </button>

          <button
            type="button"
            onClick={() => setShowInstructions((v) => !v)}
            className="flex min-h-[54px] items-center rounded-2xl border border-white/20 px-6 py-3.5 text-base font-semibold text-white shadow-lg transition hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap shrink-0"
            style={{ backgroundColor: 'rgba(12, 22, 38, 0.8)' }}
          >
            {showInstructions ? 'Hide Controls' : 'Instructions'}
          </button>
        </div>

        <p
          className="rounded-lg px-3 py-1 text-xs font-medium text-white/95"
          style={{ backgroundColor: 'rgba(12, 22, 38, 0.56)' }}
        >
          Arrow keys, WASD, Space, or swipe on mobile
        </p>
      </div>
    </div>
  );
}
