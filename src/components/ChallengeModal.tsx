import React, { useState } from 'react';
import { BmcStation, ROUTES } from '../game/bmcData';
import { evaluateBmcAnswer } from '../game/gameLogic';

interface ChallengeModalProps {
  station: BmcStation;
  alreadyUnlocked: boolean;
  onResult: (stationId: string, correct: boolean, pointsAwarded: number) => void;
  onClose: () => void;
}

export const ChallengeModal: React.FC<ChallengeModalProps> = ({
  station,
  alreadyUnlocked,
  onResult,
  onClose,
}) => {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ correct: boolean; message: string; points: number } | null>(null);

  const route = ROUTES[station.route];

  const handleSelect = (idx: number) => {
    if (feedback?.correct) return;
    setSelectedIdx(idx);
    const res = evaluateBmcAnswer(station, idx, alreadyUnlocked);
    setFeedback({
      correct: res.correct,
      message: res.explanation,
      points: res.pointsAwarded,
    });
    if (!res.correct) {
      onResult(station.id, false, 0);
    }
  };

  const handleConfirmUnlock = () => {
    if (!feedback?.correct) return;
    onResult(station.id, true, feedback.points);
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(8, 20, 32, 0.78)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="bmc-challenge-title"
    >
      <div
        className="w-full max-w-2xl rounded-2xl border border-slate-700/80 shadow-2xl overflow-hidden"
        style={{ backgroundColor: '#0f2234' }}
      >
        {/* Header */}
        <div className="px-6 pt-5 pb-4 border-b border-slate-700/70 flex items-start justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-slate-400 flex items-center gap-2 mb-1">
              <span style={{ color: route.colorHex }} className="font-semibold">
                {route.name}
              </span>
              <span aria-hidden="true">·</span>
              <span>Blok {station.order} dari 9</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num text-amber-300">{station.shortCode}</span>
            </div>
            <h2 id="bmc-challenge-title" className="text-xl md:text-2xl font-bold text-white font-display">
              {station.title} ({station.englishTitle})
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer"
          >
            Tutup
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          <p className="text-sm text-slate-300 leading-relaxed">{station.summaryNote}</p>

          {/* Case Study Box */}
          <div className="rounded-xl p-4 border border-slate-700/80 bg-slate-900/65">
            <div className="text-xs font-bold text-amber-300 mb-1">{station.caseStudyTitle}</div>
            <p className="text-sm text-slate-200 leading-relaxed">{station.caseStudyScenario}</p>
          </div>

          {/* Question & 4 Options */}
          <div>
            <h3 className="text-sm font-bold text-white mb-3">{station.question}</h3>
            <div className="space-y-2">
              {station.options.map((opt, idx) => {
                const isSelected = selectedIdx === idx;
                const isCorrectOption = idx === station.correctIndex;
                let borderClass = 'border-slate-700 hover:border-amber-400/70 bg-slate-800/70';
                if (feedback) {
                  if (isSelected && feedback.correct) {
                    borderClass = 'border-emerald-400 bg-emerald-950/60';
                  } else if (isSelected && !feedback.correct) {
                    borderClass = 'border-rose-400 bg-rose-950/60';
                  } else if (feedback.correct && isCorrectOption) {
                    borderClass = 'border-emerald-400 bg-emerald-950/60';
                  }
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelect(idx)}
                    disabled={Boolean(feedback?.correct)}
                    className={`w-full text-left px-4 py-3 rounded-xl border text-sm text-slate-100 transition-colors cursor-pointer flex items-start gap-3 ${borderClass}`}
                  >
                    <span className="font-mono-num text-xs font-bold text-amber-300 mt-0.5">
                      {String.fromCharCode(65 + idx)}.
                    </span>
                    <span className="leading-snug">{opt}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Feedback */}
          {feedback ? (
            <div
              className={`rounded-xl p-4 border ${
                feedback.correct
                  ? 'border-emerald-500/50 bg-emerald-950/50 text-emerald-100'
                  : 'border-rose-500/50 bg-rose-950/50 text-rose-100'
              }`}
            >
              <div className="text-sm font-bold mb-1">
                {feedback.correct
                  ? `Benar! Monumen ${station.shortCode} Terbuka (+${feedback.points} Skor)`
                  : 'Kurang Tepat (-1 Energi). Coba analisis kembali kasus di atas!'}
              </div>
              <p className="text-xs leading-relaxed opacity-90">{feedback.message}</p>

              {feedback.correct ? (
                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    onClick={handleConfirmUnlock}
                    className="px-5 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer"
                  >
                    Pasang ke Kanvas BMC &amp; Lanjut
                  </button>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};
