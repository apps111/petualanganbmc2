import React, { useEffect, useRef, useState } from 'react';
import { BmcStation, RouteId } from './game/bmcData';
import { GamePhase } from './game/gameLogic';
import { HudSnapshot, IslandEngine } from './game/IslandEngine';
import { soundFx } from './game/audio';
import { TitleScreen } from './components/TitleScreen';
import { GameHud } from './components/GameHud';
import { ChallengeModal } from './components/ChallengeModal';
import { BmcBoardModal } from './components/BmcBoardModal';
import { GameOverModal, PauseModal } from './components/PauseAndEndModal';
import { SingleFileHtmlModal } from './components/SingleFileHtmlModal';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  hearts: 5,
  maxHearts: 5,
  score: 0,
  coinsCollected: 0,
  elapsedSeconds: 0,
  unlockedIds: [],
  wrongAnswers: 0,
  totalAttempts: 0,
  nearestStation: null,
  nearestDistance: 0,
  canInteract: false,
  playerX: 0,
  playerZ: 22,
  playerYaw: 0,
  promptScreen: { x: 0, y: 0, visible: false },
  toastMessage: null,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<IslandEngine | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [phase, setPhase] = useState<GamePhase>('title');
  const [activeChallenge, setActiveChallenge] = useState<BmcStation | null>(null);
  const [muted, setMuted] = useState(false);
  const [showHtmlExport, setShowHtmlExport] = useState(false);

  const phaseRef = useRef<GamePhase>('title');
  phaseRef.current = phase;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new IslandEngine(container, {
      onHudUpdate: (snap) => setHud(snap),
      onOpenChallenge: (station) => setActiveChallenge(station),
      onPhaseChange: (nextPhase) => {
        setPhase(nextPhase);
        if (nextPhase !== 'challenge') {
          setActiveChallenge(null);
        }
      },
      onToggleCanvasBoard: () => {
        if (phaseRef.current === 'playing') {
          engine.setPhase('canvas_board');
        } else if (phaseRef.current === 'canvas_board') {
          engine.setPhase('playing');
        }
      },
    });
    engineRef.current = engine;

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      engine.startNewGame();
    } else {
      document.body.dataset.state = 'title';
    }

    const onMuteKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyM') {
        setMuted((prev) => {
          const next = !prev;
          soundFx.setMuted(next);
          return next;
        });
      }
    };
    window.addEventListener('keydown', onMuteKey);

    return () => {
      window.removeEventListener('keydown', onMuteKey);
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleStart = () => {
    engineRef.current?.startNewGame();
  };

  const handleToggleMute = () => {
    setMuted((prev) => {
      const next = !prev;
      soundFx.setMuted(next);
      return next;
    });
  };

  const handleChallengeResult = (stationId: string, correct: boolean, pointsAwarded: number) => {
    engineRef.current?.submitChallengeResult(stationId, correct, pointsAwarded);
  };

  const handleGuideRoute = (routeId: RouteId) => {
    engineRef.current?.guideToRoute(routeId);
  };

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#0b2436]">
      {/* Isolated WebGL mount container */}
      <div
        ref={mountRef}
        data-testid="island-3d-viewport"
        className="absolute inset-0 w-full h-full"
      />

      {phase === 'title' ? (
        <TitleScreen
          onStart={handleStart}
          onOpenHtmlExport={() => setShowHtmlExport(true)}
        />
      ) : null}

      {phase !== 'title' ? (
        <GameHud
          hud={hud}
          muted={muted}
          onToggleMute={handleToggleMute}
          onPause={() => engineRef.current?.setPhase('paused')}
          onRestart={() => engineRef.current?.startNewGame()}
          onOpenCanvas={() => engineRef.current?.setPhase('canvas_board')}
          onOpenHtmlExport={() => setShowHtmlExport(true)}
          onGuideRoute={handleGuideRoute}
          onInteract={() => engineRef.current?.triggerInteract()}
          onJump={() => engineRef.current?.triggerJump()}
          onVirtualMove={(x, z) => engineRef.current?.setVirtualInput(x, z)}
        />
      ) : null}

      {phase === 'challenge' && activeChallenge ? (
        <ChallengeModal
          station={activeChallenge}
          alreadyUnlocked={hud.unlockedIds.includes(activeChallenge.id)}
          onResult={handleChallengeResult}
          onClose={() => engineRef.current?.setPhase('playing')}
        />
      ) : null}

      {phase === 'canvas_board' ? (
        <BmcBoardModal
          unlockedIds={hud.unlockedIds}
          onClose={() => {
            if (hud.unlockedIds.length >= 9 || hud.hearts <= 0) {
              engineRef.current?.setPhase('gameover');
            } else {
              engineRef.current?.setPhase('playing');
            }
          }}
        />
      ) : null}

      {phase === 'paused' ? (
        <PauseModal
          onResume={() => engineRef.current?.setPhase('playing')}
          onRestart={() => engineRef.current?.startNewGame()}
          onReturnTitle={() => {
            engineRef.current?.resetRun();
            engineRef.current?.setPhase('title');
          }}
          onOpenHtmlExport={() => setShowHtmlExport(true)}
        />
      ) : null}

      {phase === 'gameover' ? (
        <GameOverModal
          hud={hud}
          onPlayAgain={handleStart}
          onOpenCanvas={() => engineRef.current?.setPhase('canvas_board')}
          onOpenHtmlExport={() => setShowHtmlExport(true)}
        />
      ) : null}

      {showHtmlExport ? (
        <SingleFileHtmlModal onClose={() => setShowHtmlExport(false)} />
      ) : null}
    </main>
  );
}
