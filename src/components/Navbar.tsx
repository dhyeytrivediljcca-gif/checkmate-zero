import { Crown, Menu, Play, X } from 'lucide-react';
import { useState } from 'react';

export type AppRoute = 'home' | 'play';

interface NavbarProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
}

export function Navbar({ currentRoute, onNavigate }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (route: AppRoute) => {
    setMobileMenuOpen(false);
    onNavigate(route);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#24322B] bg-[#101513]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="group flex items-center gap-3 text-left focus:outline-none"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#39B98A]/35 bg-[#19221E] text-[#39B98A] shadow-sm transition-colors group-hover:border-[#39B98A] group-hover:bg-[#39B98A]/10">
            <Crown className="h-5 w-5" />
          </div>
          <div>
            <span className="block font-[family-name:var(--font-display)] text-base font-bold tracking-wider text-[#F4F7F5] sm:text-lg">
              CHECKMATE <span className="text-[#39B98A]">ZERO</span>
            </span>
            <span className="hidden text-[11px] font-medium tracking-widest text-[#929D96] uppercase sm:block">
              Tactical Chess Engine Arena
            </span>
          </div>
        </button>

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-2 md:flex">
          <button
            type="button"
            onClick={() => handleNav('home')}
            className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
              currentRoute === 'home'
                ? 'bg-[#19221E] text-[#F4F7F5] ring-1 ring-[#2B3B33]'
                : 'text-[#929D96] hover:bg-[#19221E]/60 hover:text-[#F4F7F5]'
            }`}
          >
            Overview
          </button>
          <button
            type="button"
            onClick={() => handleNav('play')}
            className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
              currentRoute === 'play'
                ? 'bg-[#19221E] text-[#F4F7F5] ring-1 ring-[#2B3B33]'
                : 'text-[#929D96] hover:bg-[#19221E]/60 hover:text-[#F4F7F5]'
            }`}
          >
            Game Arena
          </button>
          <div className="ml-2 h-5 w-px bg-[#24322B]" />
          <button
            type="button"
            onClick={() => handleNav('play')}
            className="ml-2 inline-flex items-center gap-2 rounded-xl bg-[#39B98A] px-4 py-2 text-sm font-semibold text-[#0B120F] shadow-sm transition-all hover:bg-[#49CA9B] active:scale-[0.98]"
          >
            <Play className="h-4 w-4 fill-current" />
            Play Now
          </button>
        </nav>

        {/* Mobile menu toggle */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#24322B] bg-[#19221E] text-[#F4F7F5] md:hidden"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-[#24322B] bg-[#131A17] px-4 py-3 md:hidden">
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => handleNav('home')}
              className={`rounded-lg px-3.5 py-2.5 text-left text-sm font-medium ${
                currentRoute === 'home'
                  ? 'bg-[#19221E] text-[#F4F7F5]'
                  : 'text-[#929D96] hover:text-[#F4F7F5]'
              }`}
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() => handleNav('play')}
              className={`rounded-lg px-3.5 py-2.5 text-left text-sm font-medium ${
                currentRoute === 'play'
                  ? 'bg-[#19221E] text-[#F4F7F5]'
                  : 'text-[#929D96] hover:text-[#F4F7F5]'
              }`}
            >
              Game Arena
            </button>
            <button
              type="button"
              onClick={() => handleNav('play')}
              className="mt-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#39B98A] px-4 py-2.5 text-sm font-semibold text-[#0B120F]"
            >
              <Play className="h-4 w-4 fill-current" />
              Play Now
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
