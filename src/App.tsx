import React, { useState, useEffect } from 'react';
import { CricketProvider, useCricket } from './context/CricketContext';
import { Header } from './components/common/Header';
import { Sidebar } from './components/common/Sidebar';
import { BottomNav } from './components/common/BottomNav';
import { Dashboard } from './pages/Dashboard';
import { NewMatch } from './pages/NewMatch';
import { LiveScoring } from './pages/LiveScoring';
import { MatchHistory } from './pages/MatchHistory';
import { Teams } from './pages/Teams';
import { Players } from './pages/Players';
import { SpectatorPage } from './pages/SpectatorPage';
import { SettingsPage } from './pages/SettingsPage';
import { StatsView } from './components/stats/StatsView';
import { MilestonePopup } from './components/milestones/MilestonePopup';
import { WinnerAnnouncementModal } from './components/scoring/WinnerAnnouncementModal';

function AppContent() {
  const {
    activeMatch,
    loadMatchById,
    allMatches,
    activeMilestone,
    dismissMilestone,
    completedMatchAnnouncement,
    dismissWinnerAnnouncement
  } = useCricket();
  const [currentView, setCurrentView] = useState<string>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [spectatorMatchId, setSpectatorMatchId] = useState<string | undefined>();

  // Parse URL hash on mount or change
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash;
      if (hash.startsWith('#/match/')) {
        const parts = hash.split('/');
        const matchId = parts[2];
        const sub = parts[3];
        if (sub === 'live') {
          setSpectatorMatchId(matchId);
          setCurrentView('spectator');
        } else {
          loadMatchById(matchId);
          setCurrentView('scoring');
        }
      }
    };

    handleHashChange();
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const handleNavigate = (view: string, matchId?: string) => {
    if (view === 'spectator') {
      setSpectatorMatchId(matchId || activeMatch?.id);
      window.location.hash = `#/match/${matchId || activeMatch?.id}/live`;
    } else if (view === 'scoring' && matchId) {
      window.location.hash = `#/match/${matchId}`;
    } else {
      window.location.hash = `#/${view}`;
    }
    setCurrentView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-surface text-text flex flex-col font-sans selection:bg-primary selection:text-white">
      {/* Top Header */}
      <Header
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
        currentView={currentView}
        onNavigate={handleNavigate}
      />

      {/* Landmark Milestone Celebration Popup */}
      <MilestonePopup
        milestone={activeMilestone}
        onDismiss={dismissMilestone}
      />

      {/* Official Match Concluded & Winner Announcement Modal */}
      <WinnerAnnouncementModal
        match={completedMatchAnnouncement}
        onClose={dismissWinnerAnnouncement}
        onNavigateToDashboard={() => handleNavigate('dashboard')}
      />

      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        {/* Desktop & Mobile Drawer Sidebar */}
        <Sidebar
          currentView={currentView}
          onNavigate={handleNavigate}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        {/* Main Content Area */}
        <main className="flex-1 px-4 py-5 md:px-8 overflow-y-auto">
          {currentView === 'dashboard' && <Dashboard onNavigate={handleNavigate} />}
          {currentView === 'new-match' && <NewMatch onNavigate={handleNavigate} />}
          {currentView === 'scoring' && <LiveScoring onNavigate={handleNavigate} />}
          {currentView === 'history' && <MatchHistory onNavigate={handleNavigate} />}
          {currentView === 'teams' && <Teams />}
          {currentView === 'players' && <Players />}
          {currentView === 'stats-overview' && (
            <div className="space-y-4">
              <StatsView match={activeMatch || allMatches[0]} allMatches={allMatches} />
            </div>
          )}
          {currentView === 'settings' && <SettingsPage />}
          {currentView === 'spectator' && (
            <SpectatorPage matchId={spectatorMatchId} onNavigate={handleNavigate} />
          )}
        </main>
      </div>

      {/* Bottom Nav on Mobile devices */}
      <BottomNav currentView={currentView} onNavigate={handleNavigate} />
    </div>
  );
}

export function App() {
  return (
    <CricketProvider>
      <AppContent />
    </CricketProvider>
  );
}

export default App;

