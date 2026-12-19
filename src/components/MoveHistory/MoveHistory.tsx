import { ScrollText } from 'lucide-react';
import { useEffect, useMemo, useRef } from 'react';
import type { MoveRecord } from '../../types/chess';
import { groupMovesIntoPairs } from '../../utils/chessHelpers';

interface MoveHistoryProps {
  moves: MoveRecord[];
  maxHeightClass?: string;
}

export function MoveHistory({
  moves,
  maxHeightClass = 'max-h-[260px] lg:max-h-[300px]',
}: MoveHistoryProps) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const movePairs = useMemo(() => groupMovesIntoPairs(moves), [moves]);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [moves.length]);

  const latestPly = moves.length;

  return (
    <div className="flex flex-col rounded-xl border border-[#24322B] bg-[#19221E]">
      <div className="flex items-center justify-between border-b border-[#24322B] px-4 py-3">
        <div className="flex items-center gap-2">
          <ScrollText className="h-4 w-4 text-[#39B98A]" />
          <h3 className="font-[family-name:var(--font-display)] text-sm font-semibold text-[#F4F7F5]">
            Move History
          </h3>
        </div>
        <span className="rounded bg-[#131A17] px-2 py-0.5 font-mono text-[11px] text-[#929D96]">
          {moves.length} {moves.length === 1 ? 'ply' : 'plies'}
        </span>
      </div>

      <div
        ref={scrollContainerRef}
        className={`custom-scrollbar overflow-y-auto px-3 py-2 ${maxHeightClass}`}
      >
        {movePairs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <p className="text-xs font-medium text-[#929D96]">
              No moves recorded yet.
            </p>
            <p className="mt-1 text-[11px] text-[#929D96]/70">
              Make your opening move as White to begin.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#222E28] font-mono text-xs sm:text-sm">
            {movePairs.map((pair) => (
              <div
                key={pair.moveNumber}
                className="grid grid-cols-[42px_1fr_1fr] items-center gap-2 py-1.5"
              >
                <span className="text-right text-xs text-[#929D96]">
                  {pair.moveNumber}.
                </span>

                <span
                  className={`rounded px-2 py-1 font-medium ${
                    pair.white?.ply === latestPly
                      ? 'bg-[#39B98A]/20 text-[#8BD8B7]'
                      : 'text-[#F4F7F5]'
                  }`}
                >
                  {pair.white?.san ?? '—'}
                </span>

                <span
                  className={`rounded px-2 py-1 font-medium ${
                    pair.black?.ply === latestPly
                      ? 'bg-[#39B98A]/20 text-[#8BD8B7]'
                      : pair.black
                        ? 'text-[#D6DFDA]'
                        : 'text-[#929D96]/40'
                  }`}
                >
                  {pair.black?.san ?? '…'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
