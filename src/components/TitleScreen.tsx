import React from 'react';

interface TitleScreenProps {
  onStart: () => void;
  onOpenHtmlExport: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({ onStart, onOpenHtmlExport }) => {
  return (
    <div
      className="fixed inset-0 z-20 flex flex-col justify-between p-6 md:p-10 pointer-events-none"
      style={{
        background:
          'linear-gradient(95deg, rgba(9, 24, 38, 0.86) 0%, rgba(9, 24, 38, 0.56) 44%, rgba(9, 24, 38, 0.08) 76%, transparent 100%)',
      }}
    >
      {/* Top Safe Margin: subtle subject descriptor */}
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium tracking-wide text-amber-200/90">
          Kreativitas, Inovasi &amp; Kewirausahaan · Materi Business Model Canvas
        </span>
      </div>

      {/* Main Left-Third Negative Space Composition (keeps 3D island & lighthouse clear on right) */}
      <div className="max-w-xl my-auto pointer-events-auto">
        <div className="mb-5">
          {/* Custom Inline SVG Island-Compass Emblem & Lockup */}
          <svg
            viewBox="0 0 495 118"
            className="w-full max-w-[460px] h-auto"
            role="img"
            aria-label="Nusa Karya: Ekspedisi Business Model Canvas"
          >
            <g transform="translate(8, 12)">
              <circle cx="44" cy="46" r="40" fill="#0f293d" stroke="#f59e0b" strokeWidth="2.5" />
              <circle cx="44" cy="46" r="32" fill="none" stroke="rgba(251,191,36,0.3)" strokeWidth="1" strokeDasharray="3 3" />
              {/* Island silhouette */}
              <path d="M16 58 Q30 34 44 38 Q56 26 72 58 Z" fill="#059669" />
              <path d="M12 58 Q44 65 76 58 L72 64 Q44 71 16 64 Z" fill="#eab308" />
              {/* Lighthouse */}
              <rect x="41" y="21" width="6" height="19" fill="#f8fafc" />
              <rect x="40" y="17" width="8" height="4" fill="#ea580c" />
              <polygon points="44,10 49,17 39,17" fill="#fbbf24" />
              {/* Compass needle */}
              <polygon points="44,4 47,12 41,12" fill="#fbbf24" />
            </g>
            <text
              x="104"
              y="48"
              fill="#f8fafc"
              fontFamily="Bricolage Grotesque, sans-serif"
              fontSize="36"
              fontWeight="800"
              letterSpacing="-0.02em"
            >
              Nusa Karya
            </text>
            <text
              x="106"
              y="76"
              fill="#fbbf24"
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontSize="16"
              fontWeight="700"
              letterSpacing="0.02em"
            >
              Ekspedisi 9 Blok Business Model Canvas
            </text>
            <text
              x="106"
              y="98"
              fill="#cbd5e1"
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontSize="12.5"
              fontWeight="500"
            >
              3 Rute Rintangan Pulau · Studi Kasus Wirausaha Nyata
            </text>
          </svg>
        </div>

        <p className="text-sm md:text-base text-slate-200/90 leading-relaxed mb-7 max-w-md">
          Jelajahi Pantai Pelanggan, Lembah Jembatan Relasi, dan Kawah Produksi. Taklukkan rintangan 3D untuk membuka 9 monumen Business Model Canvas.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="px-6 py-3 rounded-lg bg-amber-500 hover:bg-amber-400 active:translate-y-px text-slate-950 font-bold text-sm tracking-wide shadow-lg transition-transform cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
          >
            Mulai Petualangan
          </button>

          <button
            type="button"
            onClick={onOpenHtmlExport}
            className="px-4 py-3 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-600/80 text-slate-100 font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-300"
          >
            Salin / Unduh 1 File HTML (GitHub)
          </button>
        </div>
      </div>

      {/* Bottom Safe Margin: Flat single-line control hint */}
      <div className="text-xs text-slate-300/85 tracking-wide">
        WASD / Panah Gerak · Spasi Lompat · Shift Lari · Seret Layar Putar Kamera · E Buka Monumen · C Lihat Kanvas BMC
      </div>
    </div>
  );
};
