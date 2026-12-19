import { Trophy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ChessBoardArena } from '../../components/ChessBoard/ChessBoardArena';
import { GameControls } from '../../components/GameControls/GameControls';
import { GameResultModal } from '../../components/GamePanel/GameResultModal';
import { GameStatusBanner } from '../../components/GamePanel/GameStatusBanner';
import { MoveHistory } from '../../components/MoveHistory/MoveHistory';
import { PlayerCard } from '../../components/PlayerCard/PlayerCard';
import { useChessGame } from '../../hooks/useChessGame';
import type { DifficultyLevel } from '../../types/chess';

interface PlayPageProps {
  initialDifficulty: DifficultyLevel;
  onDifficultyChange: (difficulty: DifficultyLevel) => void;
}

export function PlayPage({ initialDifficulty, onDifficultyChange }: PlayPageProps) {
  const {
    fen,
    difficulty,
    setDifficulty,
    moves,
    lastMoveSquares,
    gameStatus,
    statusMessage,
    checkedKingSquare,
    gameResult,
    isGameOver,
    isComputerThinking,
    isWaitingEngineRetry,
    apiError,
    backendHealth,
    backendEngineLabel,
    pendingPromotion,
    whiteTimeSeconds,
    blackTimeSeconds,
    capturedSummary,
    canUndo,
    attemptHumanMove,
    confirmPromotion,
    cancelPromotion,
    retryComputerMove,
    undoLastTurn,
    restartMatch,
    resignMatch,
    verifyBackendHealth,
    getLegalTargetsForSquare,
  } = useChessGame(initialDifficulty);

  const [boardOrientation, setBoardOrientation] = useState<'white' | 'black'>('white');
  const [resultModalOpen, setResultModalOpen] = useState<boolean>(false);

  // Open result modal automatically whenever a game ends
  useEffect(() => {
    if (gameResult) {
      setResultModalOpen(true);
    } else {
      setResultModalOpen(false);
    }
  }, [gameResult]);

  const handleChangeDifficulty = (next: DifficultyLevel) => {
    setDifficulty(next);
    onDifficultyChange(next);
  };

  const isHumanTurn =
    !isGameOver && !isComputerThinking && !isWaitingEngineRetry && moves.length % 2 === 0;

  const whiteAdvantage =
    capturedSummary.materialAdvantage > 0 ? capturedSummary.materialAdvantage : 0;
  const blackAdvantage =
    capturedSummary.materialAdvantage < 0
      ? Math.abs(capturedSummary.materialAdvantage)
      : 0;

  const blackCard = (
    <PlayerCard
      name="Stockfish Engine"
      subtitle={difficulty}
      color="b"
      isActiveTurn={!isGameOver && moves.length % 2 === 1}
      isThinking={isComputerThinking}
      timeSeconds={blackTimeSeconds}
      capturedPieces={capturedSummary.byBlack}
      materialAdvantage={blackAdvantage}
    />
  );

  const whiteCard = (
    <PlayerCard
      name="You"
      subtitle="White"
      color="w"
      isActiveTurn={!isGameOver && moves.length % 2 === 0}
      timeSeconds={whiteTimeSeconds}
      capturedPieces={capturedSummary.byWhite}
      materialAdvantage={whiteAdvantage}
    />
  );

  return (
    <main className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
      <div className="grid items-start gap-5 lg:grid-cols-12 lg:gap-7">
        {/* Left Column: Players + Interactive Chessboard */}
        <section className="space-y-3 lg:col-span-7">
          {boardOrientation === 'white' ? blackCard : whiteCard}

          <ChessBoardArena
            fen={fen}
            boardOrientation={boardOrientation}
            isInteractive={isHumanTurn}
            isComputerThinking={isComputerThinking}
            lastMoveSquares={lastMoveSquares}
            checkedKingSquare={checkedKingSquare}
            pendingPromotion={pendingPromotion}
            onAttemptMove={attemptHumanMove}
            onConfirmPromotion={confirmPromotion}
            onCancelPromotion={cancelPromotion}
            getLegalTargetsForSquare={getLegalTargetsForSquare}
          />

          {boardOrientation === 'white' ? whiteCard : blackCard}
        </section>

        {/* Right Column: Status, Controls, Move History */}
        <aside className="space-y-4 lg:col-span-5">
          <GameStatusBanner
            gameStatus={gameStatus}
            statusMessage={statusMessage}
            isComputerThinking={isComputerThinking}
            isWaitingEngineRetry={isWaitingEngineRetry}
            apiError={apiError}
            backendHealth={backendHealth}
            backendEngineLabel={backendEngineLabel}
            onRetryEngineMove={retryComputerMove}
            onRecheckHealth={() => void verifyBackendHealth()}
          />

          {gameResult && !resultModalOpen && (
            <button
              type="button"
              onClick={() => setResultModalOpen(true)}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#39B98A]/50 bg-[#39B98A]/15 px-4 py-3 text-sm font-semibold text-[#8BD8B7] transition-colors hover:bg-[#39B98A]/25"
            >
              <Trophy className="h-4 w-4" />
              View Match Result &amp; Summary
            </button>
          )}

          <GameControls
            difficulty={difficulty}
            canUndo={canUndo}
            isComputerThinking={isComputerThinking}
            isGameOver={isGameOver}
            onChangeDifficulty={handleChangeDifficulty}
            onRestart={() => void restartMatch()}
            onUndo={undoLastTurn}
            onResign={resignMatch}
            onFlipBoard={() =>
              setBoardOrientation((prev) => (prev === 'white' ? 'black' : 'white'))
            }
          />

          <MoveHistory moves={moves} />
        </aside>
      </div>

      {resultModalOpen && (
        <GameResultModal
          result={gameResult}
          moves={moves}
          onPlayAgain={() => void restartMatch()}
          onDismiss={() => setResultModalOpen(false)}
        />
      )}
    </main>
  );
}
