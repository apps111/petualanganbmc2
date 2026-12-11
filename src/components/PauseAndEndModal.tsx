import React from 'react';
import { BMC_STATIONS } from '../game/bmcData';
import { calculateAccuracyPercent } from '../game/gameLogic';
import { HudSnapshot } from '../game/IslandEngine';

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
  onOpenHtmlExport: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  onResume,
  onRestart,
  onReturnTitle,
  onOpenHtmlExport,
}) => (
  <div
    className="fixed inset-0 z-30 flex items-center justify-center p-4"
    style={{ backgroundColor: 'rgba(8, 20, 32, 0.78)' }}
    role="dialog"
    aria-modal="true"
    aria-labelledby="pause-title"
  >
    <div
      className="w-full max-w-sm rounded-2xl border border-slate-700 p-6 shadow-2xl text-center"
      style={{ backgroundColor: '#0f2234' }}
    >
      <h2 id="pause-title" className="text-2xl font-bold text-white font-display mb-1">
        Ekspedisi Dijeda
      </h2>
      <p className="text-xs text-slate-400 mb-6">
        Atur napas sejenak sebelum melanjutkan rute Business Model Canvas.
      </p>

      <div className="space-y-2.5">
        <button
          type="button"
          onClick={onResume}
          className="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm cursor-pointer"
        >
          Lanjutkan Petualangan
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="w-full py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-sm cursor-pointer"
        >
          Mulai Ulang Pulau
        </button>
        <button
          type="button"
          onClick={onOpenHtmlExport}
          className="w-full py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 font-semibold text-sm cursor-pointer"
        >
          Salin / Unduh 1 File HTML (GitHub)
        </button>
        <button
          type="button"
          onClick={onReturnTitle}
          className="w-full py-2.5 rounded-lg bg-transparent hover:bg-slate-800/70 text-slate-400 font-medium text-xs cursor-pointer"
        >
          Kembali ke Layar Judul
        </button>
      </div>
    </div>
  </div>
);

interface GameOverModalProps {
  hud: HudSnapshot;
  onPlayAgain: () => void;
  onOpenCanvas: () => void;
  onOpenHtmlExport: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  hud,
  onPlayAgain,
  onOpenCanvas,
  onOpenHtmlExport,
}) => {
  const victory = hud.unlockedIds.length >= BMC_STATIONS.length;
  const accuracy = calculateAccuracyPercent(hud.totalAttempts, hud.wrongAnswers);
  const mins = Math.floor(hud.elapsedSeconds / 60);
  const secs = hud.elapsedSeconds % 60;
  const timeText = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(8, 20, 32, 0.84)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-title"
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-700 p-6 md:p-8 shadow-2xl text-center"
        style={{ backgroundColor: '#0f2234' }}
      >
        <div className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: victory ? '#34d399' : '#f87171' }}>
          {victory ? 'Misi Kewirausahaan Tuntas' : 'Energi Penjelajah Habis'}
        </div>
        <h2 id="gameover-title" className="text-2xl md:text-3xl font-extrabold text-white font-display mb-2">
          {victory ? 'Kanvas Bisnis Sempurna!' : 'Ekspedisi Terhenti'}
        </h2>
        <p className="text-sm text-slate-300 mb-6">
          {victory
            ? 'Kamu berhasil menaklukkan seluruh rintangan Pulau Nusa Karya dan melengkapi 9 blok Business Model Canvas.'
            : 'Rintangan pulau menguras energimu. Ambil buah kelapa hijau di sepanjang rute dan coba lagi!'}
        </p>

        {/* 3 Mastery / Progress Stat Tiles */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="rounded-xl p-3 bg-slate-900/75 border border-slate-700/70">
            <div className="text-[11px] text-slate-400 mb-1">Blok BMC</div>
            <div className="text-xl font-extrabold text-amber-400 font-mono-num">
              {hud.unlockedIds.length}/9
            </div>
          </div>
          <div className="rounded-xl p-3 bg-slate-900/75 border border-slate-700/70">
            <div className="text-[11px] text-slate-400 mb-1">Skor Akhir</div>
            <div className="text-xl font-extrabold text-white font-mono-num">{hud.score}</div>
          </div>
          <div className="rounded-xl p-3 bg-slate-900/75 border border-slate-700/70">
            <div className="text-[11px] text-slate-400 mb-1">{victory ? 'Akurasi · Waktu' : 'Akurasi Jawab'}</div>
            <div className="text-base font-extrabold text-emerald-400 font-mono-num mt-0.5">
              {accuracy}% {victory ? `· ${timeText}` : ''}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm cursor-pointer"
          >
            {victory ? 'Main Lagi' : 'Coba Lagi'}
          </button>
          <button
            type="button"
            onClick={onOpenCanvas}
            className="px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-sm cursor-pointer"
          >
            Lihat Kanvas BMC
          </button>
          <button
            type="button"
            onClick={onOpenHtmlExport}
            className="px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 font-semibold text-sm cursor-pointer"
          >
            Salin 1 File HTML
          </button>
        </div>
      </div>
    </div>
  );
};
