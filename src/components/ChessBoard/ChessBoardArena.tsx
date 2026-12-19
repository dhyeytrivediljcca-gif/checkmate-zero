import type { PieceSymbol, Square } from 'chess.js';
import { Chessboard } from 'react-chessboard';
import { useEffect, useMemo, useState } from 'react';
import type { PendingPromotion } from '../../hooks/useChessGame';
import { PIECE_UNICODE } from '../../utils/chessHelpers';

interface ChessBoardArenaProps {
  fen: string;
  boardOrientation: 'white' | 'black';
  isInteractive: boolean;
  isComputerThinking: boolean;
  lastMoveSquares: { from: Square; to: Square } | null;
  checkedKingSquare: Square | null;
  pendingPromotion: PendingPromotion | null;
  onAttemptMove: (from: Square, to: Square) => 'moved' | 'promotion' | 'illegal';
  onConfirmPromotion: (piece: Exclude<PieceSymbol, 'k' | 'p'>) => void;
  onCancelPromotion: () => void;
  getLegalTargetsForSquare: (square: Square) => Square[];
}

const PROMOTION_PIECES: { piece: Exclude<PieceSymbol, 'k' | 'p'>; label: string }[] = [
  { piece: 'q', label: 'Queen' },
  { piece: 'r', label: 'Rook' },
  { piece: 'b', label: 'Bishop' },
  { piece: 'n', label: 'Knight' },
];

export function ChessBoardArena({
  fen,
  boardOrientation,
  isInteractive,
  isComputerThinking,
  lastMoveSquares,
  checkedKingSquare,
  pendingPromotion,
  onAttemptMove,
  onConfirmPromotion,
  onCancelPromotion,
  getLegalTargetsForSquare,
}: ChessBoardArenaProps) {
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [legalTargets, setLegalTargets] = useState<Square[]>([]);

  // Clear click-selection whenever board position or interactivity changes
  useEffect(() => {
    setSelectedSquare(null);
    setLegalTargets([]);
  }, [fen, isInteractive]);

  const squareStyles = useMemo(() => {
    const styles: Record<string, React.CSSProperties> = {};

    if (lastMoveSquares) {
      styles[lastMoveSquares.from] = {
        backgroundColor: 'rgba(217, 185, 86, 0.42)',
      };
      styles[lastMoveSquares.to] = {
        backgroundColor: 'rgba(217, 185, 86, 0.54)',
      };
    }

    if (selectedSquare) {
      styles[selectedSquare] = {
        backgroundColor: 'rgba(57, 185, 138, 0.48)',
      };
    }

    for (const target of legalTargets) {
      styles[target] = {
        ...styles[target],
        backgroundImage:
          'radial-gradient(circle, rgba(16, 21, 19, 0.45) 22%, transparent 25%)',
      };
    }

    if (checkedKingSquare) {
      styles[checkedKingSquare] = {
        backgroundColor: 'rgba(239, 68, 68, 0.65)',
        boxShadow: 'inset 0 0 12px rgba(127, 29, 29, 0.9)',
      };
    }

    return styles;
  }, [checkedKingSquare, lastMoveSquares, legalTargets, selectedSquare]);

  const handleSquareClick = ({
    piece,
    square,
  }: {
    piece: { pieceType: string } | null;
    square: string;
  }) => {
    if (!isInteractive) return;

    const clickedSquare = square as Square;

    // If a source square is already selected and user clicks a legal destination
    if (selectedSquare && legalTargets.includes(clickedSquare)) {
      onAttemptMove(selectedSquare, clickedSquare);
      setSelectedSquare(null);
      setLegalTargets([]);
      return;
    }

    // If user clicks the same square again, deselect
    if (selectedSquare === clickedSquare) {
      setSelectedSquare(null);
      setLegalTargets([]);
      return;
    }

    // Select a White piece to inspect legal moves
    if (piece && piece.pieceType.startsWith('w')) {
      const targets = getLegalTargetsForSquare(clickedSquare);
      setSelectedSquare(clickedSquare);
      setLegalTargets(targets);
      return;
    }

    setSelectedSquare(null);
    setLegalTargets([]);
  };

  const handlePieceDrop = ({
    sourceSquare,
    targetSquare,
  }: {
    sourceSquare: string;
    targetSquare: string | null;
  }): boolean => {
    if (!isInteractive || !targetSquare) return false;
    if (sourceSquare === targetSquare) return false;

    const outcome = onAttemptMove(sourceSquare as Square, targetSquare as Square);
    setSelectedSquare(null);
    setLegalTargets([]);
    return outcome !== 'illegal';
  };

  return (
    <div className="relative mx-auto w-full max-w-[600px]">
      {/* Wooden Frame */}
      <div className="rounded-2xl border-4 border-[#3D2B1F] bg-[#261B14] p-2 shadow-2xl sm:p-3">
        <div className="overflow-hidden rounded-lg">
          <Chessboard
            options={{
              id: 'checkmate-zero-board',
              position: fen,
              boardOrientation,
              allowDragging: isInteractive,
              canDragPiece: ({ piece }) =>
                isInteractive && piece.pieceType.startsWith('w'),
              onPieceDrop: handlePieceDrop,
              onSquareClick: handleSquareClick,
              squareStyles,
              animationDurationInMs: 180,
              showNotation: true,
              lightSquareStyle: { backgroundColor: '#E6CBA8' },
              darkSquareStyle: { backgroundColor: '#9E6B47' },
              lightSquareNotationStyle: { color: '#7A5033', fontWeight: 600 },
              darkSquareNotationStyle: { color: '#E6CBA8', fontWeight: 600 },
              dropSquareStyle: {
                boxShadow: 'inset 0 0 0 3px #39B98A',
              },
              boardStyle: {
                borderRadius: '6px',
              },
            }}
          />
        </div>
      </div>

      {/* Subtle Engine Thinking Badge */}
      {isComputerThinking && (
        <div className="pointer-events-none absolute top-4 right-4 flex items-center gap-2 rounded-full border border-[#39B98A]/45 bg-[#101513]/90 px-3 py-1.5 text-xs font-semibold text-[#8BD8B7] shadow-lg backdrop-blur-sm">
          <span className="h-2 w-2 animate-ping rounded-full bg-[#39B98A]" />
          Engine thinking...
        </div>
      )}

      {/* Pawn Promotion Overlay Modal */}
      {pendingPromotion && (
        <div className="absolute inset-0 z-20 flex items-center justify-center rounded-2xl bg-[#101513]/75 p-4 backdrop-blur-xs">
          <div className="w-full max-w-xs rounded-2xl border border-[#2F4138] bg-[#19221E] p-4 shadow-2xl">
            <h3 className="text-center font-[family-name:var(--font-display)] text-base font-bold text-[#F4F7F5]">
              Promote Pawn
            </h3>
            <p className="mt-1 text-center text-xs text-[#929D96]">
              Choose a piece for square {pendingPromotion.to.toUpperCase()}
            </p>
            <div className="mt-4 grid grid-cols-4 gap-2">
              {PROMOTION_PIECES.map(({ piece, label }) => (
                <button
                  key={piece}
                  type="button"
                  onClick={() => onConfirmPromotion(piece)}
                  aria-label={`Promote to ${label}`}
                  className="flex flex-col items-center justify-center rounded-xl border border-[#2D3E35] bg-[#131A17] py-3 transition-all hover:border-[#39B98A] hover:bg-[#39B98A]/15"
                >
                  <span className="text-3xl leading-none text-[#FFFDF8]">
                    {PIECE_UNICODE.w[piece]}
                  </span>
                  <span className="mt-1.5 text-[11px] font-medium text-[#929D96]">
                    {label}
                  </span>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onCancelPromotion}
              className="mt-3 w-full rounded-lg border border-[#2A3831] py-1.5 text-xs font-medium text-[#929D96] transition-colors hover:text-[#F4F7F5]"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
