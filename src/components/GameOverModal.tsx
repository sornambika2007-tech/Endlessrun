import { Coins, Home, RotateCcw, Trophy } from 'lucide-react';
import type { HudSnapshot } from '../game/types';

interface GameOverModalProps {
  hud: HudSnapshot;
  onRestart: () => void;
  onMenu: () => void;
}

export function GameOverModal({ hud, onRestart, onMenu }: GameOverModalProps) {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(8, 15, 28, 0.68)' }}
    >
      <div
        className="animate-pop-in w-full max-w-md rounded-2xl border border-white/15 p-6 text-white shadow-2xl sm:p-7"
        style={{ backgroundColor: 'rgba(12, 22, 38, 0.94)' }}
      >
        <div className="text-center">
          <h2 className="text-3xl font-extrabold tracking-tight text-white">Game Over</h2>
          {hud.crashReason && (
            <p className="mt-1 text-sm text-slate-300">{hud.crashReason}</p>
          )}
          {hud.isNewBest && (
            <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-bold text-[#ffb800]">
              <Trophy className="h-4 w-4" />
              New Best Score
            </p>
          )}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-white/10 bg-white/5 p-3.5 text-center">
            <div className="text-xs font-medium text-slate-300">Final Score</div>
            <div className="mt-1 font-hud text-2xl font-bold text-white">
              {hud.score.toLocaleString()}
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/5 p-3.5 text-center">
            <div className="text-xs font-medium text-slate-300">Best Score</div>
            <div className="mt-1 font-hud text-2xl font-bold text-[#ffb800]">
              {hud.highScore.toLocaleString()}
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/5 p-3.5 text-center">
            <div className="flex items-center justify-center gap-1 text-xs font-medium text-slate-300">
              <Coins className="h-3.5 w-3.5 text-[#ffb800]" />
              Coins Collected
            </div>
            <div className="mt-1 font-hud text-xl font-bold text-white">
              {hud.coins.toLocaleString()}
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/5 p-3.5 text-center">
            <div className="text-xs font-medium text-slate-300">Distance</div>
            <div className="mt-1 font-hud text-xl font-bold text-[#38bdf8]">
              {hud.distance.toLocaleString()} m
            </div>
          </div>
        </div>

        <div className="mt-3 text-center text-xs text-slate-300">
          Top speed <span className="font-hud font-bold text-white">{hud.topSpeedKmh} km/h</span>
          <span className="mx-2 text-white/25" aria-hidden="true">
            ·
          </span>
          Total coins <span className="font-hud font-bold text-[#ffb800]">{hud.totalCoins.toLocaleString()}</span>
        </div>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={onRestart}
            className="flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#ff5a36] px-6 py-3 text-base font-bold text-white transition hover:bg-[#ff6d4d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffb800] whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4" />
            Play Again
          </button>

          <button
            type="button"
            onClick={onMenu}
            className="flex min-h-[50px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/15 whitespace-nowrap"
          >
            <Home className="h-4 w-4" />
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
}
