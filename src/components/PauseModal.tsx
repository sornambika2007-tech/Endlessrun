import { Home, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import type { HudSnapshot } from '../game/types';

interface PauseModalProps {
  hud: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onMenu: () => void;
  onToggleMute: () => void;
}

export function PauseModal({
  hud,
  onResume,
  onRestart,
  onMenu,
  onToggleMute,
}: PauseModalProps) {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(8, 15, 28, 0.62)' }}
    >
      <div
        className="animate-pop-in w-full max-w-sm rounded-2xl border border-white/15 p-6 text-white shadow-2xl"
        style={{ backgroundColor: 'rgba(12, 22, 38, 0.94)' }}
      >
        <h2 className="text-center text-2xl font-extrabold tracking-tight">Game Paused</h2>

        <div className="mt-4 flex items-center justify-center gap-4 border-y border-white/10 py-3 text-sm text-slate-200">
          <span>
            Score <strong className="font-hud text-white">{hud.score.toLocaleString()}</strong>
          </span>
          <span className="text-white/25" aria-hidden="true">
            ·
          </span>
          <span>
            Coins <strong className="font-hud text-[#ffb800]">{hud.coins}</strong>
          </span>
          <span className="text-white/25" aria-hidden="true">
            ·
          </span>
          <span>
            <strong className="font-hud text-white">{hud.distance}</strong>m
          </span>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#ff5a36] px-5 py-3 text-base font-bold text-white transition hover:bg-[#ff6d4d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffb800]"
          >
            <Play className="h-4 w-4 fill-current" />
            Resume
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/15"
          >
            <RotateCcw className="h-4 w-4" />
            Restart
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onToggleMute}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-white/10"
            >
              {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              {hud.muted ? 'Sound Off' : 'Sound On'}
            </button>
            <button
              type="button"
              onClick={onMenu}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-white/10"
            >
              <Home className="h-4 w-4" />
              Menu
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
