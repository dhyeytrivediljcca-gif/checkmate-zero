import type { Color, PieceSymbol } from 'chess.js';
import { Bot, Clock, User } from 'lucide-react';
import { formatClock, PIECE_UNICODE } from '../../utils/chessHelpers';

interface PlayerCardProps {
  name: string;
  subtitle: string;
  color: Color;
  isActiveTurn: boolean;
  isThinking?: boolean;
  timeSeconds: number;
  capturedPieces: PieceSymbol[];
  materialAdvantage: number;
}

export function PlayerCard({
  name,
  subtitle,
  color,
  isActiveTurn,
  isThinking = false,
  timeSeconds,
  capturedPieces,
  materialAdvantage,
}: PlayerCardProps) {
  const isLowTime = timeSeconds > 0 && timeSeconds <= 60;
  // Color of the pieces captured BY this player is the opposite color
  const capturedPieceColor: Color = color === 'w' ? 'b' : 'w';

  return (
    <div
      className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-all sm:px-4 sm:py-3 ${
        isActiveTurn
          ? 'border-[#39B98A]/65 bg-[#19221E] shadow-md shadow-[#39B98A]/5'
          : 'border-[#24322B] bg-[#141B18]'
      }`}
    >
      {/* Left: Avatar + Name + Captured Pieces */}
      <div className="flex min-w-0 items-center gap-3">
        <div
          className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
            color === 'w'
              ? 'border-[#D8D3C8]/30 bg-[#F4F7F5] text-[#101513]'
              : 'border-[#39B98A]/35 bg-[#101513] text-[#39B98A]'
          }`}
        >
          {color === 'w' ? (
            <User className="h-5 w-5" />
          ) : (
            <Bot className="h-5 w-5" />
          )}
          {isActiveTurn && (
            <span
              className={`absolute -top-1 -right-1 h-3 w-3 rounded-full border-2 border-[#19221E] ${
                isThinking ? 'animate-pulse bg-[#39B98A]' : 'bg-[#39B98A]'
              }`}
            />
          )}
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="truncate font-[family-name:var(--font-display)] text-sm font-bold text-[#F4F7F5] sm:text-base">
              {name}
            </span>
            <span className="rounded bg-[#212D27] px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-[#8BD8B7] uppercase">
              {subtitle}
            </span>
            {isThinking && (
              <span className="hidden items-center gap-1 text-xs font-medium text-[#39B98A] sm:inline-flex">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#39B98A]" />
                Thinking
              </span>
            )}
          </div>

          {/* Captured pieces row */}
          <div className="mt-1 flex min-h-[20px] flex-wrap items-center gap-1">
            {capturedPieces.length > 0 ? (
              <div className="flex flex-wrap items-center leading-none">
                {capturedPieces.map((piece, index) => (
                  <span
                    key={`${piece}-${index}`}
                    className={`text-sm sm:text-base ${
                      capturedPieceColor === 'w'
                        ? 'text-[#EAE7DF]'
                        : 'text-[#8FA096]'
                    }`}
                  >
                    {PIECE_UNICODE[capturedPieceColor][piece]}
                  </span>
                ))}
              </div>
            ) : (
              <span className="text-[11px] text-[#929D96]/70">No captures yet</span>
            )}

            {materialAdvantage > 0 && (
              <span className="ml-1 rounded bg-[#39B98A]/15 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#8BD8B7]">
                +{materialAdvantage}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Right: Digital Clock */}
      <div
        className={`flex shrink-0 items-center gap-2 rounded-xl border px-3 py-1.5 font-mono text-base font-bold tracking-tight sm:px-3.5 sm:py-2 sm:text-lg ${
          isLowTime && isActiveTurn
            ? 'border-red-500/50 bg-red-500/10 text-red-400'
            : isActiveTurn
              ? 'border-[#39B98A]/50 bg-[#101513] text-[#F4F7F5]'
              : 'border-[#24322B] bg-[#101513]/70 text-[#929D96]'
        }`}
      >
        <Clock className="h-4 w-4 opacity-75" />
        <span>{formatClock(timeSeconds)}</span>
      </div>
    </div>
  );
}
