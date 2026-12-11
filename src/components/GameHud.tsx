import React from 'react';
import { BMC_STATIONS, RouteId, ROUTES } from '../game/bmcData';
import { HudSnapshot } from '../game/IslandEngine';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onRestart: () => void;
  onOpenCanvas: () => void;
  onOpenHtmlExport: () => void;
  onGuideRoute: (routeId: RouteId) => void;
  onInteract: () => void;
  onJump: () => void;
  onVirtualMove: (x: number, z: number) => void;
}

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  muted,
  onToggleMute,
  onPause,
  onRestart,
  onOpenCanvas,
  onOpenHtmlExport,
  onGuideRoute,
  onInteract,
  onJump,
  onVirtualMove,
}) => {
  const unlockedSet = new Set(hud.unlockedIds);

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-4 md:p-5">
      {/* Top Row: 3 compact perimeter clusters */}
      <div className="flex flex-wrap sm:flex-nowrap items-start justify-between gap-2 md:gap-4">
        {/* Top-Left: Vitality Sockets, Score & BMC Progress */}
        <div
          className="pointer-events-auto rounded-xl px-2.5 sm:px-3.5 py-2 border border-amber-200/20 shadow-lg flex items-center gap-2.5 sm:gap-4"
          style={{ backgroundColor: 'rgba(11, 27, 42, 0.88)' }}
        >
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-1">
              Energi Penjelajah
            </div>
            <div className="flex items-center gap-1" aria-label={`Energi ${hud.hearts} dari ${hud.maxHearts}`}>
              {Array.from({ length: hud.maxHearts }).map((_, idx) => {
                const full = idx < hud.hearts;
                return (
                  <svg key={idx} viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
                    <path
                      d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                      fill={full ? '#ef4444' : 'rgba(51, 65, 85, 0.7)'}
                      stroke="#0f172a"
                      strokeWidth="1.8"
                    />
                  </svg>
                );
              })}
            </div>
          </div>

          <div className="h-8 w-px bg-slate-700/70" />

          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
              Blok BMC
            </div>
            <div className="text-xl font-extrabold text-amber-400 font-mono-num leading-tight">
              {hud.unlockedIds.length}
              <span className="text-sm text-slate-400 font-semibold">/9</span>
            </div>
          </div>

          <div className="h-8 w-px bg-slate-700/70" />

          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
              Skor · Waktu
            </div>
            <div className="text-sm font-bold text-slate-100 font-mono-num">
              {hud.score} <span className="text-slate-500">·</span> {formatTimer(hud.elapsedSeconds)}
            </div>
          </div>
        </div>

        {/* Top-Center: Route Compass & Quick Trailhead Navigator */}
        <div
          className="hidden lg:flex pointer-events-auto flex-col items-center rounded-xl px-4 py-2 border border-slate-600/40 shadow-lg"
          style={{ backgroundColor: 'rgba(11, 27, 42, 0.86)' }}
        >
          {hud.nearestStation ? (
            <div className="flex items-center gap-2 text-xs text-slate-200 mb-1.5">
              <span className="font-semibold" style={{ color: hud.nearestStation.accentHex }}>
                {ROUTES[hud.nearestStation.route].name}
              </span>
              <span className="text-slate-500">·</span>
              <span className="font-bold text-white">
                {hud.nearestStation.shortCode}: {hud.nearestStation.title}
              </span>
              <span className="text-slate-500">·</span>
              <span className="font-mono-num text-amber-300">{hud.nearestDistance}m</span>
            </div>
          ) : null}

          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-slate-400 mr-1">Pintu Rute:</span>
            {(['west', 'north', 'east'] as RouteId[]).map((rid) => (
              <button
                key={rid}
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onGuideRoute(rid);
                }}
                className="px-2.5 py-1 rounded text-[11px] font-semibold text-slate-100 hover:brightness-110 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                style={{ backgroundColor: ROUTES[rid].colorHex }}
              >
                {rid === 'west' ? 'Barat (CS/VP/CH)' : rid === 'north' ? 'Utara (CR/R$/KR)' : 'Timur (KA/KP/C$)'}
              </button>
            ))}
          </div>
        </div>

        {/* Top-Right: Square Icon Utility Controls */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenCanvas();
            }}
            className="h-9 sm:h-10 px-2.5 sm:px-3 rounded-lg border border-amber-400/40 text-amber-200 hover:text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            style={{ backgroundColor: 'rgba(11, 27, 42, 0.9)' }}
            aria-label="Buka Papan Kanvas BMC [C]"
            title="Papan Kanvas BMC (C)"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 fill-none stroke-current" strokeWidth="2">
              <rect x="3" y="4" width="18" height="16" rx="2" />
              <path d="M9 4v16M15 4v16M3 12h18" />
            </svg>
            <span className="hidden sm:inline">Kanvas [C]</span>
            <span className="sm:hidden">BMC</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenHtmlExport();
            }}
            className="h-9 sm:h-10 px-2.5 sm:px-3 rounded-lg border border-slate-500/50 text-slate-200 hover:text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
            style={{ backgroundColor: 'rgba(11, 27, 42, 0.9)' }}
            aria-label="Ekspor 1 File HTML untuk GitHub"
          >
            HTML
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="w-10 h-10 rounded-lg border border-slate-500/50 text-slate-200 hover:text-white flex items-center justify-center cursor-pointer"
            style={{ backgroundColor: 'rgba(11, 27, 42, 0.9)' }}
            aria-label={muted ? 'Nyalakan Suara [M]' : 'Matikan Suara [M]'}
            title="Suara (M)"
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5 fill-none stroke-current" strokeWidth="2">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              {muted ? (
                <path d="M22 9l-6 6M16 9l6 6" />
              ) : (
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14" />
              )}
            </svg>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            className="w-10 h-10 rounded-lg border border-slate-500/50 text-slate-200 hover:text-white flex items-center justify-center cursor-pointer"
            style={{ backgroundColor: 'rgba(11, 27, 42, 0.9)' }}
            aria-label="Mulai Ulang [R]"
            title="Mulai Ulang (R)"
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5 fill-none stroke-current" strokeWidth="2">
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
              <path d="M3 3v5h5" />
            </svg>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            className="w-10 h-10 rounded-lg border border-slate-500/50 text-slate-200 hover:text-white flex items-center justify-center cursor-pointer"
            style={{ backgroundColor: 'rgba(11, 27, 42, 0.9)' }}
            aria-label="Jeda Game [P]"
            title="Jeda (Esc / P)"
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5 fill-none stroke-current" strokeWidth="2">
              <rect x="6" y="4" width="4" height="16" />
              <rect x="14" y="4" width="4" height="16" />
            </svg>
          </button>
        </div>
      </div>

      {/* Contextual Toast Feedback (Bottom-Center, lifted on mobile above D-pad) */}
      {hud.toastMessage ? (
        <div
          className="fixed bottom-40 sm:bottom-5 left-1/2 -translate-x-1/2 z-20 px-4 py-2 rounded-lg text-xs font-semibold text-amber-100 border border-amber-400/40 shadow-lg whitespace-nowrap"
          style={{ backgroundColor: 'rgba(11, 27, 42, 0.92)' }}
        >
          {hud.toastMessage}
        </div>
      ) : null}

      {/* World-to-screen Monument Interact Prompt */}
      {hud.canInteract && hud.nearestStation && hud.promptScreen.visible ? (
        <div
          className="fixed z-20 pointer-events-auto"
          style={{
            left: `${hud.promptScreen.x}px`,
            top: `${hud.promptScreen.y}px`,
            transform: 'translate(-50%, -100%)',
          }}
        >
          <button
            type="button"
            onClick={onInteract}
            className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-xl border border-amber-200 cursor-pointer whitespace-nowrap"
          >
            [E] Buka Monumen {hud.nearestStation.shortCode} · {hud.nearestStation.title}
          </button>
        </div>
      ) : null}

      {/* Bottom Row: Minimap (Left) & Compact On-Screen Touch/Mouse Pad (Right) */}
      <div className="flex items-end justify-between gap-4 mt-auto">
        {/* Bottom-Left: Live Projected Island Route Minimap */}
        <div
          className="pointer-events-auto rounded-xl p-2 border border-slate-600/40 shadow-lg hidden sm:block"
          style={{ backgroundColor: 'rgba(11, 27, 42, 0.88)' }}
        >
          <svg viewBox="-50 -52 100 88" className="w-36 h-32 block" aria-label="Peta Mini Pulau Nusa Karya">
            <rect x="-50" y="-52" width="100" height="88" rx="6" fill="#0b3a53" />
            {/* Island landmass silhouette */}
            <ellipse cx="0" cy="-8" rx="41" ry="40" fill="#2d6a4f" stroke="#d4a373" strokeWidth="2.5" />
            {/* Trail Lines */}
            <path d="M0,22 L0,4 M0,4 L-12,4 L-14,12 M-12,4 L-34,4 L-30,-16" stroke="#f59e0b" strokeWidth="1.8" fill="none" strokeDasharray="2 1.5" />
            <path d="M0,4 L0,-10 L-9,-10 M0,-10 L0,-34 L-14,-42" stroke="#38bdf8" strokeWidth="1.8" fill="none" strokeDasharray="2 1.5" />
            <path d="M0,4 L14,2 L16,10 M14,2 L34,2 L30,-20" stroke="#10b981" strokeWidth="1.8" fill="none" strokeDasharray="2 1.5" />

            {/* 9 BMC Monument Dots */}
            {BMC_STATIONS.map((s) => {
              const done = unlockedSet.has(s.id);
              return (
                <g key={s.id} transform={`translate(${s.x}, ${s.z})`}>
                  <circle r={done ? 3.2 : 2.6} fill={done ? '#fbbf24' : s.accentHex} stroke="#0f172a" strokeWidth="1" />
                </g>
              );
            })}

            {/* Player Arrow */}
            <g transform={`translate(${hud.playerX}, ${hud.playerZ}) rotate(${(-hud.playerYaw * 180) / Math.PI})`}>
              <polygon points="0,-4.5 3.2,3.5 0,1.8 -3.2,3.5" fill="#ffffff" stroke="#0f172a" strokeWidth="0.9" />
            </g>
          </svg>
          <div className="text-[10px] text-slate-300 text-center mt-1 font-medium">
            Peta Pulau · 3 Rute BMC
          </div>
        </div>

        {/* Bottom-Right: Accessible On-Screen Action & Movement Pad */}
        <div className="pointer-events-auto flex items-end gap-3 ml-auto">
          {hud.canInteract && hud.nearestStation ? (
            <button
              type="button"
              onClick={onInteract}
              className="px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-lg cursor-pointer whitespace-nowrap"
            >
              Periksa {hud.nearestStation.shortCode} [E]
            </button>
          ) : null}

          <div
            className="grid grid-cols-3 gap-1 p-1.5 rounded-xl border border-slate-600/40"
            style={{ backgroundColor: 'rgba(11, 27, 42, 0.85)' }}
          >
            <div />
            <button
              type="button"
              onPointerDown={() => onVirtualMove(0, -1)}
              onPointerUp={() => onVirtualMove(0, 0)}
              onPointerLeave={() => onVirtualMove(0, 0)}
              className="w-9 h-9 rounded bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-bold cursor-pointer"
              aria-label="Maju"
            >
              ▲
            </button>
            <div />
            <button
              type="button"
              onPointerDown={() => onVirtualMove(-1, 0)}
              onPointerUp={() => onVirtualMove(0, 0)}
              onPointerLeave={() => onVirtualMove(0, 0)}
              className="w-9 h-9 rounded bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-bold cursor-pointer"
              aria-label="Kiri"
            >
              ◀
            </button>
            <button
              type="button"
              onPointerDown={onJump}
              className="w-9 h-9 rounded bg-amber-600 hover:bg-amber-500 text-white text-[10px] font-bold cursor-pointer"
              aria-label="Lompat"
            >
              LOMPAT
            </button>
            <button
              type="button"
              onPointerDown={() => onVirtualMove(1, 0)}
              onPointerUp={() => onVirtualMove(0, 0)}
              onPointerLeave={() => onVirtualMove(0, 0)}
              className="w-9 h-9 rounded bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-bold cursor-pointer"
              aria-label="Kanan"
            >
              ▶
            </button>
            <div />
            <button
              type="button"
              onPointerDown={() => onVirtualMove(0, 1)}
              onPointerUp={() => onVirtualMove(0, 0)}
              onPointerLeave={() => onVirtualMove(0, 0)}
              className="w-9 h-9 rounded bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-bold cursor-pointer"
              aria-label="Mundur"
            >
              ▼
            </button>
            <div />
          </div>
        </div>
      </div>
    </div>
  );
};
