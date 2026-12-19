import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type { BackendHealthState, GameStatus } from '../../types/chess';

interface GameStatusBannerProps {
  gameStatus: GameStatus;
  statusMessage: string;
  isComputerThinking: boolean;
  isWaitingEngineRetry: boolean;
  apiError: string | null;
  backendHealth: BackendHealthState;
  backendEngineLabel: string;
  onRetryEngineMove: () => void;
  onRecheckHealth: () => void;
}

export function GameStatusBanner({
  gameStatus,
  statusMessage,
  isComputerThinking,
  isWaitingEngineRetry,
  apiError,
  backendHealth,
  backendEngineLabel,
  onRetryEngineMove,
  onRecheckHealth,
}: GameStatusBannerProps) {
  const isCheckState = gameStatus === 'check';
  const isEnded =
    gameStatus === 'checkmate' ||
    gameStatus === 'stalemate' ||
    gameStatus === 'draw' ||
    gameStatus === 'resigned' ||
    gameStatus === 'timeout';

  return (
    <div className="space-y-2.5">
      {/* Primary Turn / Check / End Banner */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-3 ${
          isCheckState
            ? 'border-amber-500/50 bg-amber-500/10 text-amber-200'
            : isEnded
              ? 'border-[#39B98A]/50 bg-[#39B98A]/10 text-[#F4F7F5]'
              : 'border-[#24322B] bg-[#19221E] text-[#F4F7F5]'
        }`}
      >
        <div className="flex items-center gap-2.5">
          {isComputerThinking ? (
            <Loader2 className="h-4 w-4 animate-spin text-[#39B98A]" />
          ) : isCheckState ? (
            <ShieldAlert className="h-4 w-4 text-amber-400" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-[#39B98A]" />
          )}
          <span className="text-sm font-semibold">{statusMessage}</span>
        </div>

        {/* Backend Health Pill */}
        <button
          type="button"
          onClick={onRecheckHealth}
          title="Click to re-check FastAPI backend & Stockfish health"
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
            backendHealth === 'online'
              ? 'border-[#39B98A]/40 bg-[#39B98A]/10 text-[#8BD8B7]'
              : backendHealth === 'degraded'
                ? 'border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20'
                : backendHealth === 'checking'
                  ? 'border-[#2F4138] bg-[#131A17] text-[#929D96]'
                  : 'border-red-500/35 bg-red-500/10 text-red-300 hover:bg-red-500/20'
          }`}
        >
          {backendHealth === 'online' ? (
            <>
              <Wifi className="h-3 w-3" />
              {backendEngineLabel} Online
            </>
          ) : backendHealth === 'degraded' ? (
            <>
              <AlertTriangle className="h-3 w-3" />
              API Up • Engine Missing
            </>
          ) : backendHealth === 'checking' ? (
            <>
              <Loader2 className="h-3 w-3 animate-spin" />
              Checking API...
            </>
          ) : (
            <>
              <WifiOff className="h-3 w-3" />
              Backend Offline
            </>
          )}
        </button>
      </div>

      {/* API Error Alert with Retry */}
      {apiError && (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-red-500/40 bg-red-950/35 px-4 py-3 text-xs text-red-200 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
            <div>
              <p className="font-semibold text-red-100">Backend Communication Error</p>
              <p className="mt-0.5 text-red-200/85">{apiError}</p>
            </div>
          </div>

          {isWaitingEngineRetry && (
            <button
              type="button"
              onClick={onRetryEngineMove}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-red-500/25 px-3 py-1.5 font-semibold text-red-100 ring-1 ring-red-400/40 transition-colors hover:bg-red-500/35"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry Move
            </button>
          )}
        </div>
      )}
    </div>
  );
}
