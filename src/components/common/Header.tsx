import React, { useState } from 'react';
import { useCricket } from '../../context/CricketContext';
import {
  Plus,
  Search,
  Volume2,
  VolumeX,
  Menu,
  MapPin,
  RefreshCw,
  Shield,
  User,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

interface HeaderProps {
  onOpenMobileMenu?: () => void;
  currentView: string;
  onNavigate: (view: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenMobileMenu,
  currentView,
  onNavigate
}) => {
  const {
    isOnline,
    currentUser,
    switchUserRole,
    activeMatch,
    isAudioMuted,
    toggleAudio
  } = useCricket();

  const [showRoleMenu, setShowRoleMenu] = useState(false);
  const [syncToast, setSyncToast] = useState(false);

  const handleSyncStatus = () => {
    setSyncToast(true);
    setTimeout(() => setSyncToast(false), 2000);
  };

  const isScoringView = currentView === 'scoring' && activeMatch;

  return (
    <header className="h-16 border-b border-border-custom bg-surface/85 backdrop-blur-md sticky top-0 z-40 px-4 sm:px-8 flex items-center justify-between text-text">
      {/* Left side */}
      <div className="flex items-center gap-3 sm:gap-4 flex-1 min-w-0">
        <button
          onClick={onOpenMobileMenu}
          className="md:hidden p-2 rounded-lg bg-surface-card border border-border-custom text-text-muted hover:text-white"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {isScoringView ? (
          <div className="flex items-center gap-2 sm:gap-3 truncate">
            <div className="flex items-center gap-2 shrink-0">
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
              <span className="font-mono text-xs uppercase tracking-wider text-primary font-bold hidden xs:inline">
                LIVE MATCH
              </span>
            </div>
            <span className="text-border-custom text-sm hidden xs:inline">/</span>
            <h1 className="font-display text-xs sm:text-sm font-semibold tracking-wide text-text uppercase truncate">
              {activeMatch.tournamentName || activeMatch.name} •{' '}
              <span className="text-text-muted font-normal">
                {activeMatch.format} ({activeMatch.teamA.shortName} vs {activeMatch.teamB.shortName})
              </span>
            </h1>
          </div>
        ) : (
          <div className="flex items-center gap-3 w-full max-w-md">
            <div
              onClick={() => onNavigate('dashboard')}
              className="flex items-center gap-2.5 cursor-pointer select-none md:hidden shrink-0"
            >
              <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/30 flex items-center justify-center text-primary font-display font-bold text-lg shadow-[0_0_16px_rgba(225,29,72,0.35)]">
                S
              </div>
            </div>

            <div className="relative w-full max-w-sm hidden sm:block">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-subtle w-4 h-4" />
              <input
                type="text"
                placeholder="Search matches, squads, players..."
                className="w-full bg-surface-card text-white text-xs pl-10 pr-4 py-2 rounded-lg border border-border-custom focus:outline-none focus:border-primary placeholder:text-text-subtle transition-colors"
              />
            </div>
          </div>
        )}
      </div>

      {/* Right side actions */}
      <div className="flex items-center gap-2 sm:gap-4 shrink-0">
        {/* Venue Badge on Scoring View */}
        {isScoringView && (
          <div className="hidden lg:flex items-center gap-1.5 text-xs text-text-muted bg-surface-card px-3 py-1.5 rounded-lg border border-border-custom truncate max-w-[200px]">
            <MapPin className="w-3.5 h-3.5 text-text-subtle shrink-0" />
            <span className="truncate">{activeMatch.venue || 'Stadium'}</span>
          </div>
        )}

        {/* Live Ticker Minimal on non-scoring view if active match exists */}
        {!isScoringView && activeMatch && (
          <button
            onClick={() => onNavigate('scoring')}
            className="hidden xl:flex items-center gap-2 bg-surface-card hover:bg-surface-elevated px-3 py-1.5 rounded-lg border border-border-custom transition-colors"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
            <span className="font-mono text-[11px] uppercase tracking-wider text-text-muted">
              LIVE
            </span>
            <span className="font-mono text-xs font-semibold text-white ml-1">
              {activeMatch.teamA.shortName} {activeMatch.innings1.totalRuns}/{activeMatch.innings1.totalWickets} ({activeMatch.innings1.oversFormatted})
            </span>
          </button>
        )}

        {/* Sync Status / Online Button */}
        <button
          onClick={handleSyncStatus}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all ${
            isOnline
              ? 'bg-surface-card hover:bg-surface-elevated text-text border-border-custom'
              : 'bg-amber-950/40 text-amber-300 border-amber-600/40'
          }`}
          title={isOnline ? 'Online - Database synchronized' : 'Offline - Ready to sync'}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${syncToast ? 'animate-spin text-primary' : 'text-text-subtle'}`} />
          <span className="hidden sm:inline">Sync Status</span>
        </button>

        {/* Audio Toggle */}
        <button
          onClick={toggleAudio}
          className={`p-1.5 rounded-lg border transition-colors ${
            isAudioMuted
              ? 'bg-surface-card border-border-custom text-text-subtle hover:text-white'
              : 'bg-primary/10 border-primary/30 text-primary'
          }`}
          title={isAudioMuted ? 'Unmute Audio Commentary' : 'Mute Audio Commentary'}
          aria-label={isAudioMuted ? 'Unmute audio' : 'Mute audio'}
        >
          {isAudioMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>

        {/* New Match Button */}
        <button
          onClick={() => onNavigate('new-match')}
          className="flex items-center gap-1.5 px-3.5 py-1.5 bg-primary text-white text-xs font-semibold rounded-lg hover:bg-primary-hover transition-colors shadow-sm shadow-primary/30 active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden xs:inline">NEW MATCH</span>
        </button>

        <div className="h-5 w-px bg-border-custom hidden sm:block" />

        {/* User Role Profile Pill */}
        <div className="relative">
          <button
            onClick={() => setShowRoleMenu(!showRoleMenu)}
            className="flex items-center gap-2.5 p-1 rounded-lg hover:bg-surface-card transition-colors"
          >
            <div className="w-8 h-8 rounded-full bg-primary/20 border border-primary/40 flex items-center justify-center text-primary font-bold text-xs">
              {currentUser.role === 'admin' ? 'AD' : 'MS'}
            </div>
            <div className="flex flex-col text-left hidden sm:flex leading-tight">
              <span className="text-xs font-semibold text-text">
                {currentUser.fullName || 'Marcus Sterling'}
              </span>
              <span className="text-[10px] text-text-muted capitalize">
                {currentUser.role === 'scorer'
                  ? 'Lead Scorer'
                  : currentUser.role === 'admin'
                  ? 'Administrator'
                  : 'Match Analyst'}
              </span>
            </div>
          </button>

          {/* Role selection dropdown */}
          {showRoleMenu && (
            <div className="absolute right-0 mt-2 w-48 rounded-xl bg-surface-card border border-border-custom shadow-2xl py-2 z-50">
              <div className="px-3 py-1.5 border-b border-border-custom text-[11px] font-mono uppercase text-text-subtle">
                Switch Role Profile
              </div>
              {(['scorer', 'creator', 'spectator', 'admin'] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => {
                    switchUserRole(r);
                    setShowRoleMenu(false);
                  }}
                  className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-surface-elevated transition-colors ${
                    currentUser.role === r ? 'text-primary font-bold' : 'text-text-muted'
                  }`}
                >
                  <span className="capitalize">{r === 'scorer' ? 'Lead Scorer' : r}</span>
                  {currentUser.role === r && <CheckCircle2 className="w-3.5 h-3.5 text-primary" />}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Sync Status Toast Popup */}
      {syncToast && (
        <div className="fixed bottom-6 right-6 bg-surface-card border border-primary text-text font-mono text-xs font-medium px-4 py-3 rounded-xl shadow-2xl z-50 flex items-center gap-2.5 animate-in fade-in duration-200">
          <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
          <span>Sync Status: <strong className="text-white">Telemetry & DB Synchronized</strong></span>
        </div>
      )}
    </header>
  );
};
