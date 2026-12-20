import { Coins, Pause, Shield, Sparkles, Volume2, VolumeX, Zap, Magnet, ArrowUpCircle } from 'lucide-react';
import { POWERUP_META, PowerUpType, type HudSnapshot } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  onPause: () => void;
  onToggleMute: () => void;
}

function PowerUpIcon({ type }: { type: PowerUpType }) {
  switch (type) {
    case PowerUpType.Magnet:
      return <Magnet className="h-4 w-4" />;
    case PowerUpType.SuperJump:
      return <ArrowUpCircle className="h-4 w-4" />;
    case PowerUpType.SpeedBoost:
      return <Zap className="h-4 w-4" />;
    case PowerUpType.Shield:
      return <Shield className="h-4 w-4" />;
    case PowerUpType.Multiplier:
      return <Sparkles className="h-4 w-4" />;
  }
}

export function GameHud({ hud, onPause, onToggleMute }: GameHudProps) {
  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4 sm:p-6">
      {/* Top HUD Bar */}
      <div className="flex items-start justify-between gap-3">
        {/* Left: Coins & Distance */}
        <div
          className="flex flex-col gap-1 rounded-xl border border-white/15 px-3.5 py-2 text-white shadow-lg sm:flex-row sm:items-center sm:gap-4"
          style={{ backgroundColor: 'rgba(12, 22, 38, 0.78)' }}
        >
          <div className="flex items-center gap-1.5">
            <Coins className="h-4 w-4 text-[#ffb800]" />
            <span className="font-hud text-lg font-bold leading-none">
              {hud.coins}
            </span>
          </div>
          <span className="hidden text-white/25 sm:inline" aria-hidden="true">
            ·
          </span>
          <div className="flex items-baseline gap-1 text-slate-200">
            <span className="font-hud text-base font-bold leading-none text-white">
              {hud.distance}
            </span>
            <span className="text-xs text-slate-300">m</span>
          </div>
          <span className="hidden text-white/25 sm:inline" aria-hidden="true">
            ·
          </span>
          <div className="hidden items-baseline gap-1 text-slate-200 sm:flex">
            <span className="font-hud text-base font-bold leading-none text-[#38bdf8]">
              {hud.speedKmh}
            </span>
            <span className="text-xs text-slate-300">km/h</span>
          </div>
        </div>

        {/* Center: Live Score Counter */}
        <div
          className="flex flex-col items-center rounded-xl border border-white/15 px-5 py-2 text-center shadow-lg"
          style={{ backgroundColor: 'rgba(12, 22, 38, 0.82)' }}
        >
          <div className="flex items-center gap-2">
            <span className="font-hud text-2xl font-bold leading-none text-white sm:text-3xl">
              {hud.score.toLocaleString()}
            </span>
            {hud.multiplier > 1 && (
              <span className="font-hud text-sm font-bold text-[#ffb800]">
                {hud.multiplier}x
              </span>
            )}
          </div>
          <span className="mt-0.5 text-[11px] font-medium text-slate-300">
            Best {hud.highScore.toLocaleString()}
          </span>
        </div>

        {/* Right: Audio + Pause */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 text-white shadow-lg transition hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffb800]"
            style={{ backgroundColor: 'rgba(12, 22, 38, 0.78)' }}
          >
            {hud.muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
          </button>
          <button
            type="button"
            onClick={onPause}
            aria-label="Pause game"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 text-white shadow-lg transition hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffb800]"
            style={{ backgroundColor: 'rgba(12, 22, 38, 0.78)' }}
          >
            <Pause className="h-5 w-5 fill-current" />
          </button>
        </div>
      </div>

      {/* Transient Event Flash (Power-up / Close Call / Smash) */}
      {hud.flash && (
        <div
          key={hud.flash.id}
          className="animate-hud-flash pointer-events-none fixed left-1/2 top-28 z-20 whitespace-nowrap font-hud text-xl font-bold tracking-wide sm:text-2xl"
          style={{
            color: hud.flash.color,
            textShadow: '0 3px 12px rgba(12, 22, 38, 0.85)',
          }}
        >
          {hud.flash.text}
        </div>
      )}

      {/* Bottom: Active Power-Up Timers (only visible when active, zero viewport clutter) */}
      <div className="flex flex-wrap items-end justify-center gap-2.5">
        {hud.activePowerUps.map((p) => {
          const meta = POWERUP_META[p.type];
          const pct = Math.max(0, Math.min(100, (p.remaining / p.duration) * 100));
          return (
            <div
              key={p.type}
              className="flex min-w-[130px] flex-col gap-1 rounded-xl border border-white/15 px-3 py-2 text-white shadow-lg"
              style={{ backgroundColor: 'rgba(12, 22, 38, 0.84)' }}
            >
              <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                <span className="flex items-center gap-1.5" style={{ color: meta.color }}>
                  <PowerUpIcon type={p.type} />
                  {meta.short}
                </span>
                <span className="font-hud text-slate-200">{Math.ceil(p.remaining)}s</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full transition-[width] duration-75"
                  style={{ width: `${pct}%`, backgroundColor: meta.color }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
