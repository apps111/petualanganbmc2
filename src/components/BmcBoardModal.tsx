import React from 'react';
import { BMC_STATIONS, BmcBlockCode } from '../game/bmcData';

interface BmcBoardModalProps {
  unlockedIds: string[];
  onClose: () => void;
}

export const BmcBoardModal: React.FC<BmcBoardModalProps> = ({ unlockedIds, onClose }) => {
  const unlockedSet = new Set(unlockedIds);
  const byCode = new Map(BMC_STATIONS.map((s) => [s.code, s]));

  const renderCell = (code: BmcBlockCode, className = '') => {
    const st = byCode.get(code)!;
    const unlocked = unlockedSet.has(st.id);
    return (
      <div
        className={`rounded-xl p-3 border flex flex-col justify-between ${
          unlocked ? 'border-amber-400/60 bg-slate-800/85' : 'border-slate-700/70 bg-slate-900/70'
        } ${className}`}
      >
        <div>
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-xs font-bold text-white">{st.title}</span>
            <span
              className="text-[11px] font-mono-num font-bold"
              style={{ color: unlocked ? '#fbbf24' : '#64748b' }}
            >
              {st.shortCode}
            </span>
          </div>
          <p className="text-[11px] text-slate-400 leading-snug">{st.englishTitle}</p>
        </div>

        <div className="mt-3 pt-2 border-t border-slate-700/60 text-xs">
          {unlocked ? (
            <p className="text-emerald-300 font-medium leading-snug">{st.canvasExample}</p>
          ) : (
            <p className="text-slate-500 italic">Belum terbuka — jelajahi monumen {st.shortCode} di pulau</p>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(8, 20, 32, 0.82)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="bmc-board-title"
    >
      <div
        className="w-full max-w-5xl rounded-2xl border border-slate-700/80 shadow-2xl p-6 max-h-[90vh] overflow-y-auto"
        style={{ backgroundColor: '#0f2234' }}
      >
        <div className="flex items-center justify-between gap-4 mb-5">
          <div>
            <h2 id="bmc-board-title" className="text-xl md:text-2xl font-bold text-white font-display">
              Papan Business Model Canvas ({unlockedIds.length}/9 Terbuka)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Tata letak 9 blok utama model bisnis yang dikumpulkan dari Pulau Nusa Karya
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
          >
            Kembali ke Pulau
          </button>
        </div>

        {/* Authentic Strategyzer 9-Block Grid */}
        <div className="grid grid-cols-1 md:grid-cols-10 gap-2.5">
          {renderCell('KP', 'md:col-span-2 md:row-span-2 min-h-[150px]')}
          {renderCell('KA', 'md:col-span-2')}
          {renderCell('VP', 'md:col-span-2 md:row-span-2 min-h-[150px]')}
          {renderCell('CR', 'md:col-span-2')}
          {renderCell('CS', 'md:col-span-2 md:row-span-2 min-h-[150px]')}
          {renderCell('KR', 'md:col-span-2')}
          {renderCell('CH', 'md:col-span-2')}
          {renderCell('CS_COST', 'md:col-span-5')}
          {renderCell('RS', 'md:col-span-5')}
        </div>
      </div>
    </div>
  );
};
