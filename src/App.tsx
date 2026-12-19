import { useEffect, useState } from 'react';
import { type AppRoute, Navbar } from './components/Navbar';
import { HomePage } from './pages/Home/HomePage';
import { PlayPage } from './pages/Play/PlayPage';
import type { DifficultyLevel } from './types/chess';

function getInitialRoute(): AppRoute {
  if (typeof window !== 'undefined' && window.location.pathname === '/play') {
    return 'play';
  }
  return 'home';
}

export function App() {
  const [route, setRoute] = useState<AppRoute>(getInitialRoute);
  const [selectedDifficulty, setSelectedDifficulty] =
    useState<DifficultyLevel>('expert');

  useEffect(() => {
    const handlePopState = () => {
      setRoute(window.location.pathname === '/play' ? 'play' : 'home');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = (nextRoute: AppRoute) => {
    const targetPath = nextRoute === 'play' ? '/play' : '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#101513] text-[#F4F7F5]">
      <Navbar currentRoute={route} onNavigate={navigateTo} />

      {route === 'home' ? (
        <HomePage
          selectedDifficulty={selectedDifficulty}
          onSelectDifficulty={setSelectedDifficulty}
          onStartPlay={() => navigateTo('play')}
        />
      ) : (
        <PlayPage
          initialDifficulty={selectedDifficulty}
          onDifficultyChange={setSelectedDifficulty}
        />
      )}
    </div>
  );
}

export default App;
