import { motion } from 'framer-motion';
import {
  ArrowRight,
  Cpu,
  Gauge,
  History,
  Play,
  ShieldCheck,
  Swords,
  Timer,
} from 'lucide-react';
import { DIFFICULTY_OPTIONS } from '../../utils/chessHelpers';
import type { DifficultyLevel } from '../../types/chess';

interface HomePageProps {
  selectedDifficulty: DifficultyLevel;
  onSelectDifficulty: (difficulty: DifficultyLevel) => void;
  onStartPlay: () => void;
}

const FEATURES = [
  {
    icon: Cpu,
    title: 'Stockfish Engine Core',
    description:
      'Every move you play is answered by a dedicated FastAPI + Stockfish backend calibrated for razor-sharp tactical resistance.',
  },
  {
    icon: ShieldCheck,
    title: 'Strict Legal Validation',
    description:
      'Powered by chess.js on the client to enforce castling, en passant, pawn promotion, check, checkmate, and draw rules before submission.',
  },
  {
    icon: Gauge,
    title: 'Five Escalating Tiers',
    description:
      'Step up from Easy warm-ups to Expert and Maximum strength, switching difficulty cleanly between games.',
  },
  {
    icon: History,
    title: 'Live Algebraic Scorecard',
    description:
      'Track every ply in clean White/Black move pairs alongside captured material counts and game clock pressure.',
  },
  {
    icon: Timer,
    title: 'Focused Match Tempo',
    description:
      'Dual player clocks, instant check alerts, and zero-clutter controls keep your attention locked on the 64 squares.',
  },
  {
    icon: Swords,
    title: 'Built for Serious Play',
    description:
      'Classic wooden board contrast on a dark charcoal canvas engineered for long, comfortable calculation sessions.',
  },
];

// Compact 8x8 preview board layout (starting rank visual accent)
const PREVIEW_SQUARES = Array.from({ length: 64 }, (_, index) => {
  const row = Math.floor(index / 8);
  const col = index % 8;
  const isLight = (row + col) % 2 === 0;
  return { index, row, col, isLight };
});

const PREVIEW_PIECES: Record<string, string> = {
  '0-0': '♜',
  '0-1': '♞',
  '0-2': '♝',
  '0-3': '♛',
  '0-4': '♚',
  '0-5': '♝',
  '0-6': '♞',
  '0-7': '♜',
  '1-0': '♟',
  '1-1': '♟',
  '1-2': '♟',
  '1-3': '♟',
  '1-4': '♟',
  '1-6': '♟',
  '1-7': '♟',
  '3-4': '♟',
  '4-4': '♙',
  '5-5': '♘',
  '6-0': '♙',
  '6-1': '♙',
  '6-2': '♙',
  '6-3': '♙',
  '6-5': '♙',
  '6-6': '♙',
  '6-7': '♙',
  '7-0': '♖',
  '7-1': '♘',
  '7-2': '♗',
  '7-3': '♕',
  '7-4': '♔',
  '7-5': '♗',
  '7-7': '♖',
};

export function HomePage({
  selectedDifficulty,
  onSelectDifficulty,
  onStartPlay,
}: HomePageProps) {
  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      {/* Hero Section */}
      <section className="grid items-center gap-8 rounded-2xl border border-[#24322B] bg-[#19221E] p-6 shadow-2xl sm:p-10 lg:grid-cols-12 lg:gap-10">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="lg:col-span-7"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-[#39B98A]/30 bg-[#39B98A]/10 px-3 py-1 text-xs font-semibold tracking-wider text-[#8BD8B7] uppercase">
            <span className="h-1.5 w-1.5 rounded-full bg-[#39B98A]" />
            Human vs Stockfish MVP
          </div>

          <h1 className="mt-4 font-[family-name:var(--font-display)] text-3xl leading-tight font-bold tracking-tight text-[#F4F7F5] sm:text-5xl">
            Every blunder punished.{' '}
            <span className="text-[#39B98A]">Outthink the engine.</span>
          </h1>

          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#929D96] sm:text-lg">
            CHECKMATE ZERO is a precision chess arena built for focused one-on-one matches
            against a formidable Stockfish opponent. Step onto a classic wooden board with
            strict rule validation, live move notation, and zero distractions.
          </p>

          {/* Quick Difficulty Picker on Landing */}
          <div className="mt-6">
            <span className="block text-xs font-semibold tracking-wider text-[#929D96] uppercase">
              Select Starting Difficulty
            </span>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {DIFFICULTY_OPTIONS.map((tier) => {
                const active = selectedDifficulty === tier.id;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => onSelectDifficulty(tier.id)}
                    className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all sm:text-sm ${
                      active
                        ? 'border-[#39B98A] bg-[#39B98A]/15 text-[#8BD8B7] shadow-sm'
                        : 'border-[#2A3831] bg-[#131A17] text-[#929D96] hover:border-[#3A4D43] hover:text-[#F4F7F5]'
                    }`}
                  >
                    {tier.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Primary Actions */}
          <div className="mt-7 flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              onClick={onStartPlay}
              className="inline-flex items-center gap-2.5 rounded-xl bg-[#39B98A] px-6 py-3.5 text-sm font-bold text-[#0B120F] shadow-lg shadow-[#39B98A]/20 transition-all hover:bg-[#49CA9B] active:scale-[0.98] sm:text-base"
            >
              <Play className="h-4 w-4 fill-current" />
              Play Now
              <ArrowRight className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2 rounded-xl border border-[#2A3831] bg-[#131A17] px-4 py-3 text-xs text-[#929D96] sm:text-sm">
              <span className="font-mono font-semibold text-[#8BD8B7]">64 SQUARES</span>
              <span>•</span>
              <span>Classic Wood • Dark Arena</span>
            </div>
          </div>
        </motion.div>

        {/* Right Board Preview Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4, delay: 0.08 }}
          className="lg:col-span-5"
        >
          <div className="rounded-2xl border border-[#2A3831] bg-[#131A17] p-4 shadow-xl">
            <div className="mb-3 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#39B98A]" />
                <span className="font-semibold text-[#F4F7F5]">Stockfish Engine</span>
                <span className="rounded bg-[#19221E] px-1.5 py-0.5 font-mono text-[10px] text-[#8BD8B7] uppercase">
                  {selectedDifficulty}
                </span>
              </div>
              <span className="font-mono text-[#929D96]">1. e4 e5 2. Nf3</span>
            </div>

            <div className="grid aspect-square w-full grid-cols-8 overflow-hidden rounded-lg border-2 border-[#4A3525] shadow-inner">
              {PREVIEW_SQUARES.map(({ index, row, col, isLight }) => {
                const piece = PREVIEW_PIECES[`${row}-${col}`];
                const isHighlighted = (row === 4 && col === 4) || (row === 5 && col === 5);
                const isBlackPiece =
                  piece && ['♜', '♞', '♝', '♛', '♚', '♟'].includes(piece);

                return (
                  <div
                    key={index}
                    className={`flex items-center justify-center text-lg select-none sm:text-2xl ${
                      isHighlighted
                        ? isLight
                          ? 'bg-[#D7C97B]'
                          : 'bg-[#AA8B43]'
                        : isLight
                          ? 'bg-[#E6CBA8]'
                          : 'bg-[#9E6B47]'
                    }`}
                  >
                    {piece && (
                      <span
                        className={
                          isBlackPiece
                            ? 'text-[#1A1410] drop-shadow-[0_1px_1px_rgba(255,255,255,0.2)]'
                            : 'text-[#FFFDF8] drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]'
                        }
                      >
                        {piece}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-3 flex items-center justify-between text-xs text-[#929D96]">
              <span>You play White</span>
              <span className="font-mono text-[#39B98A]">Ready for Opening</span>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Feature Grid */}
      <section className="mt-10">
        <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-[#F4F7F5]">
              Engineered for Focused Chess
            </h2>
            <p className="mt-1 text-sm text-[#929D96]">
              Everything you need for competitive Human vs Computer matches—nothing you don&apos;t.
            </p>
          </div>
          <span className="font-mono text-xs text-[#8BD8B7]">MVP v1.0 • FASTAPI READY</span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature, idx) => {
            const Icon = feature.icon;
            return (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: idx * 0.04 }}
                className="rounded-2xl border border-[#24322B] bg-[#19221E] p-5 transition-colors hover:border-[#39B98A]/50"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#39B98A]/25 bg-[#131A17] text-[#39B98A]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-[family-name:var(--font-display)] text-base font-semibold text-[#F4F7F5]">
                  {feature.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#929D96]">
                  {feature.description}
                </p>
              </motion.div>
            );
          })}
        </div>
      </section>
    </main>
  );
}
