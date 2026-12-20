/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { GameOverModal } from './components/GameOverModal';
import { PauseModal } from './components/PauseModal';
import { StartScreen } from './components/StartScreen';
import { MetroRushEngine } from './game/engine';
import { loadSavedStats } from './game/storage';
import { GamePhase, type HudSnapshot } from './game/types';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<MetroRushEngine | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const [hud, setHud] = useState<HudSnapshot>(() => {
    const saved = loadSavedStats();
    return {
      phase: GamePhase.Menu,
      score: 0,
      highScore: saved.highScore,
      isNewBest: false,
      coins: 0,
      totalCoins: saved.totalCoins,
      distance: 0,
      bestDistance: saved.bestDistance,
      speedKmh: 48,
      topSpeedKmh: 48,
      multiplier: 1,
      activePowerUps: [],
      muted: saved.muted,
      crashReason: '',
      flash: null,
    };
  });

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new MetroRushEngine(
      container,
      (snapshot) => setHud(snapshot),
      () => setContextLost(true),
    );
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  return (
    <main className="relative h-full w-full overflow-hidden bg-[#1e3a5f]">
      {/* Dedicated isolated WebGL canvas container */}
      <div
        ref={mountRef}
        className="absolute inset-0 h-full w-full"
        aria-label="Metro Rush Adventure 3D viewport"
      />

      {contextLost && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center p-6 text-center text-white"
          style={{ backgroundColor: 'rgba(12, 22, 38, 0.94)' }}
        >
          <h2 className="text-2xl font-bold">Graphics Context Interrupted</h2>
          <p className="mt-2 max-w-sm text-sm text-slate-300">
            The 3D display lost its WebGL context. Reload the page to jump back onto the tracks.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 rounded-xl bg-[#ff5a36] px-6 py-3 text-sm font-bold text-white hover:bg-[#ff6d4d]"
          >
            Reload Game
          </button>
        </div>
      )}

      {hud.phase === GamePhase.Menu && (
        <StartScreen
          hud={hud}
          onPlay={() => engineRef.current?.startGame()}
          onToggleMute={() => engineRef.current?.toggleMute()}
        />
      )}

      {(hud.phase === GamePhase.Playing || hud.phase === GamePhase.Paused) && (
        <GameHud
          hud={hud}
          onPause={() => engineRef.current?.pauseGame()}
          onToggleMute={() => engineRef.current?.toggleMute()}
        />
      )}

      {hud.phase === GamePhase.Paused && (
        <PauseModal
          hud={hud}
          onResume={() => engineRef.current?.resumeGame()}
          onRestart={() => engineRef.current?.startGame()}
          onMenu={() => engineRef.current?.returnToMenu()}
          onToggleMute={() => engineRef.current?.toggleMute()}
        />
      )}

      {hud.phase === GamePhase.GameOver && (
        <GameOverModal
          hud={hud}
          onRestart={() => engineRef.current?.startGame()}
          onMenu={() => engineRef.current?.returnToMenu()}
        />
      )}
    </main>
  );
}
