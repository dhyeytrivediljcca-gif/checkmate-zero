import {
  ArrowUpDown,
  Flag,
  RotateCcw,
  SlidersHorizontal,
  Undo2,
} from 'lucide-react';
import { useState } from 'react';
import type { DifficultyLevel } from '../../types/chess';
import { DIFFICULTY_OPTIONS } from '../../utils/chessHelpers';

interface GameControlsProps {
  difficulty: DifficultyLevel;
  canUndo: boolean;
  isComputerThinking: boolean;
  isGameOver: boolean;
  onChangeDifficulty: (difficulty: DifficultyLevel) => void;
  onRestart: () => void;
  onUndo: () => void;
  onResign: () => void;
  onFlipBoard: () => void;
}

export function GameControls({
  difficulty,
  canUndo,
  isComputerThinking,
  isGameOver,
  onChangeDifficulty,
  onRestart,
  onUndo,
  onResign,
  onFlipBoard,
}: GameControlsProps) {
  const [confirmResign, setConfirmResign] = useState(false);

  const selectedTier = DIFFICULTY_OPTIONS.find((d) => d.id === difficulty);

  const handleResignClick = () => {
    if (!confirmResign) {
      setConfirmResign(true);
      return;
    }
    setConfirmResign(false);
    onResign();
  };

  return (
    <div className="space-y-4 rounded-xl border border-[#24322B] bg-[#19221E] p-4">
      {/* Difficulty Selection */}
      <div>
        <div className="flex items-center justify-between">
          <label
            htmlFor="difficulty-select"
            className="flex items-center gap-2 font-[family-name:var(--font-display)] text-sm font-semibold text-[#F4F7F5]"
          >
            <SlidersHorizontal className="h-4 w-4 text-[#39B98A]" />
            Engine Difficulty
          </label>
          <span className="rounded bg-[#131A17] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#8BD8B7]">
            {selectedTier?.badge}
          </span>
        </div>

        <div className="mt-2.5 grid grid-cols-5 gap-1.5">
          {DIFFICULTY_OPTIONS.map((option) => {
            const active = option.id === difficulty;
            return (
              <button
                key={option.id}
                type="button"
                disabled={isComputerThinking}
                onClick={() => onChangeDifficulty(option.id)}
                className={`rounded-lg border px-1.5 py-2 text-center text-[11px] font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-50 sm:text-xs ${
                  active
                    ? 'border-[#39B98A] bg-[#39B98A]/18 text-[#8BD8B7]'
                    : 'border-[#2A3831] bg-[#131A17] text-[#929D96] hover:border-[#3D5247] hover:text-[#F4F7F5]'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        {selectedTier && (
          <p className="mt-2 text-xs text-[#929D96]">{selectedTier.tagline}</p>
        )}
      </div>

      <div className="h-px bg-[#24322B]" />

      {/* Action Buttons */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => {
            setConfirmResign(false);
            onRestart();
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#2F4138] bg-[#131A17] px-3 py-2.5 text-xs font-semibold text-[#F4F7F5] transition-colors hover:border-[#39B98A] hover:bg-[#1E2A24] sm:text-sm"
        >
          <RotateCcw className="h-4 w-4 text-[#39B98A]" />
          Restart
        </button>

        <button
          type="button"
          disabled={!canUndo}
          onClick={() => {
            setConfirmResign(false);
            onUndo();
          }}
          title="Undo your last move (syncs via FEN)"
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#2F4138] bg-[#131A17] px-3 py-2.5 text-xs font-semibold text-[#F4F7F5] transition-colors hover:border-[#39B98A] hover:bg-[#1E2A24] disabled:cursor-not-allowed disabled:opacity-40 sm:text-sm"
        >
          <Undo2 className="h-4 w-4 text-[#8BD8B7]" />
          Undo
        </button>

        <button
          type="button"
          onClick={onFlipBoard}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#2F4138] bg-[#131A17] px-3 py-2.5 text-xs font-semibold text-[#929D96] transition-colors hover:border-[#3D5247] hover:text-[#F4F7F5] sm:text-sm"
        >
          <ArrowUpDown className="h-4 w-4" />
          Flip Board
        </button>

        {!confirmResign ? (
          <button
            type="button"
            disabled={isGameOver}
            onClick={handleResignClick}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2.5 text-xs font-semibold text-red-300 transition-colors hover:border-red-500/60 hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-40 sm:text-sm"
          >
            <Flag className="h-4 w-4" />
            Resign
          </button>
        ) : (
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={handleResignClick}
              className="flex-1 rounded-xl bg-red-600 px-2 py-2.5 text-xs font-bold text-white transition-colors hover:bg-red-500"
            >
              Confirm
            </button>
            <button
              type="button"
              onClick={() => setConfirmResign(false)}
              className="rounded-xl border border-[#2F4138] bg-[#131A17] px-2.5 py-2.5 text-xs font-medium text-[#929D96] hover:text-[#F4F7F5]"
            >
              No
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
