import { AnimatePresence, motion } from 'framer-motion';
import { Award, Handshake, RotateCcw, ShieldX, X } from 'lucide-react';
import { Chessboard } from 'react-chessboard';
import type { GameResult, MoveRecord } from '../../types/chess';
import { MoveHistory } from '../MoveHistory/MoveHistory';

interface GameResultModalProps {
  result: GameResult | null;
  moves: MoveRecord[];
  onPlayAgain: () => void;
  onDismiss: () => void;
}

export function GameResultModal({
  result,
  moves,
  onPlayAgain,
  onDismiss,
}: GameResultModalProps) {
  if (!result) return null;

  const isVictory = result.winner === 'human';
  const isDraw = result.winner === 'draw';

  const title = isVictory ? 'Victory' : isDraw ? 'Draw' : 'Defeat';

  const accentClasses = isVictory
    ? 'border-[#39B98A]/50 bg-[#39B98A]/15 text-[#8BD8B7]'
    : isDraw
      ? 'border-amber-400/40 bg-amber-400/10 text-amber-200'
      : 'border-red-500/40 bg-red-500/10 text-red-300';

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#090D0B]/80 p-4 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ duration: 0.2 }}
          className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#2B3B33] bg-[#19221E] p-5 shadow-2xl sm:p-6"
        >
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Close result dialog"
            className="absolute top-4 right-4 rounded-lg border border-[#2A3831] bg-[#131A17] p-1.5 text-[#929D96] transition-colors hover:text-[#F4F7F5]"
          >
            <X className="h-4 w-4" />
          </button>

          {/* Header */}
          <div className="flex items-center gap-3.5 pr-8">
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border ${accentClasses}`}
            >
              {isVictory ? (
                <Award className="h-6 w-6" />
              ) : isDraw ? (
                <Handshake className="h-6 w-6" />
              ) : (
                <ShieldX className="h-6 w-6" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-[#F4F7F5]">
                  {title}
                </h2>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase ${accentClasses}`}
                >
                  {result.status}
                </span>
              </div>
              <p className="mt-0.5 text-sm text-[#929D96]">{result.reason}</p>
            </div>
          </div>

          {/* Summary Stats */}
          <div className="mt-5 grid grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-[#24322B] bg-[#131A17] p-3 text-center">
              <span className="block text-[11px] text-[#929D96] uppercase">Outcome</span>
              <span className="mt-0.5 block font-[family-name:var(--font-display)] text-sm font-bold text-[#F4F7F5]">
                {title}
              </span>
            </div>
            <div className="rounded-xl border border-[#24322B] bg-[#131A17] p-3 text-center">
              <span className="block text-[11px] text-[#929D96] uppercase">
                Total Moves
              </span>
              <span className="mt-0.5 block font-mono text-sm font-bold text-[#F4F7F5]">
                {result.totalMoves}
              </span>
            </div>
            <div className="rounded-xl border border-[#24322B] bg-[#131A17] p-3 text-center">
              <span className="block text-[11px] text-[#929D96] uppercase">
                Total Plies
              </span>
              <span className="mt-0.5 block font-mono text-sm font-bold text-[#F4F7F5]">
                {moves.length}
              </span>
            </div>
          </div>

          {/* Final Position + Move History */}
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-[#24322B] bg-[#131A17] p-3">
              <span className="mb-2 block text-xs font-semibold text-[#929D96]">
                Final Position
              </span>
              <div className="mx-auto max-w-[230px] overflow-hidden rounded-lg border-2 border-[#3D2B1F]">
                <Chessboard
                  options={{
                    id: 'result-final-board',
                    position: result.finalFen,
                    allowDragging: false,
                    showNotation: false,
                    lightSquareStyle: { backgroundColor: '#E6CBA8' },
                    darkSquareStyle: { backgroundColor: '#9E6B47' },
                  }}
                />
              </div>
            </div>

            <MoveHistory moves={moves} maxHeightClass="max-h-[230px]" />
          </div>

          {/* Actions */}
          <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={onDismiss}
              className="rounded-xl border border-[#2A3831] bg-[#131A17] px-4 py-2.5 text-sm font-semibold text-[#929D96] transition-colors hover:text-[#F4F7F5]"
            >
              Inspect Board
            </button>
            <button
              type="button"
              onClick={onPlayAgain}
              className="inline-flex items-center gap-2 rounded-xl bg-[#39B98A] px-5 py-2.5 text-sm font-bold text-[#0B120F] transition-colors hover:bg-[#49CA9B]"
            >
              <RotateCcw className="h-4 w-4" />
              Play Again
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
