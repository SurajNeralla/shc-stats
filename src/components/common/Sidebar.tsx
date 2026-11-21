import React from 'react';
import {
  LayoutDashboard,
  PlusCircle,
  Radio,
  History,
  Users,
  UserCheck,
  BarChart2,
  Settings,
  X,
  Activity
} from 'lucide-react';
import { useCricket } from '../../context/CricketContext';

interface SidebarProps {
  currentView: string;
  onNavigate: (view: string) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentView,
  onNavigate,
  mobileOpen,
  onCloseMobile
}) => {
  const { activeMatch, allMatches, currentUser } = useCricket();

  const liveMatchesCount = allMatches.filter((m) => m.status === 'live').length;

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'new-match', label: 'Create Match', icon: PlusCircle },
    {
      id: 'scoring',
      label: 'Live Matches',
      icon: Radio,
      badge: liveMatchesCount > 0 ? liveMatchesCount : (activeMatch ? 1 : undefined)
    },
    { id: 'history', label: 'Match History', icon: History },
    { id: 'teams', label: 'Teams', icon: Users },
    { id: 'players', label: 'Players', icon: UserCheck },
    { id: 'stats-overview', label: 'Statistics', icon: BarChart2 },
    { id: 'settings', label: 'Settings', icon: Settings }
  ];

  const handleSelect = (id: string) => {
    onNavigate(id);
    onCloseMobile();
  };

  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm md:hidden"
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-surface-card border-r border-border-custom flex flex-col justify-between transition-transform duration-300 md:static md:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col">
          {/* Logo Branding */}
          <div className="px-6 pt-6 pb-6">
            <div className="flex items-center justify-between">
              <div
                onClick={() => handleSelect('dashboard')}
                className="flex items-center gap-3 cursor-pointer select-none group"
              >
                <div className="w-9 h-9 rounded-lg bg-primary/10 border border-primary/30 flex items-center justify-center text-primary font-display font-bold text-xl shadow-[0_0_16px_rgba(225,29,72,0.35)] group-hover:scale-105 transition-transform">
                  S
                </div>
                <div className="flex flex-col">
                  <span className="font-display font-bold text-lg tracking-wider text-text uppercase leading-none">
                    Skyhigh
                  </span>
                  <span className="font-mono text-[10px] tracking-widest text-primary uppercase font-bold mt-1">
                    Cricket
                  </span>
                </div>
              </div>

              {/* Mobile Close Button */}
              <button
                onClick={onCloseMobile}
                className="p-1 rounded-lg bg-surface-elevated text-text-muted hover:text-white md:hidden"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="flex flex-col gap-1 px-4 mt-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleSelect(item.id)}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-primary text-white shadow-md shadow-primary/25 font-semibold'
                      : 'text-text-muted hover:bg-surface-elevated hover:text-text'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className="w-[18px] h-[18px]" />
                    <span>{item.label}</span>
                  </div>

                  {item.badge !== undefined && (
                    <span
                      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono font-bold ${
                        isActive
                          ? 'bg-black/30 text-white'
                          : 'bg-surface-elevated text-primary border border-primary/20'
                      }`}
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Section */}
        <div className="flex flex-col">
          {/* Active Match Quick Card if activeMatch */}
          {activeMatch && (
            <div className="mx-4 mb-2 p-3 rounded-xl bg-surface-subtle border border-border-custom space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-primary font-bold uppercase tracking-wider flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary animate-ping" />
                  Live Match
                </span>
                <span className="text-text-subtle font-mono text-[10px]">
                  {activeMatch.format}
                </span>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs font-bold text-text">
                  <span>{activeMatch.teamA.shortName}</span>
                  <span className="font-mono text-primary">
                    {activeMatch.innings1.totalRuns}/{activeMatch.innings1.totalWickets}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs font-bold text-text-muted">
                  <span>{activeMatch.teamB.shortName}</span>
                  <span className="font-mono text-[11px]">
                    {activeMatch.innings2
                      ? `${activeMatch.innings2.totalRuns}/${activeMatch.innings2.totalWickets}`
                      : 'Yet to bat'}
                  </span>
                </div>
              </div>

              <button
                onClick={() => handleSelect('scoring')}
                className="w-full py-1.5 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-bold text-center transition-colors shadow-sm shadow-primary/20"
              >
                Score Match
              </button>
            </div>
          )}

          {/* Match Analyst Quick Profile */}
          <div className="p-3.5 mx-4 mb-2 rounded-xl bg-surface-subtle border border-border-custom flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-primary/20 border border-primary/40 flex items-center justify-center text-primary font-bold text-xs shrink-0">
              {currentUser.role === 'admin' ? 'AD' : 'MS'}
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-xs font-semibold text-text truncate">
                {currentUser.fullName || 'Marcus Sterling'}
              </span>
              <span className="text-[11px] text-text-muted capitalize">
                {currentUser.role === 'scorer'
                  ? 'Lead Scorer'
                  : currentUser.role === 'admin'
                  ? 'Administrator'
                  : 'Match Analyst'}
              </span>
            </div>
          </div>

          {/* Engine Status Strip Footer */}
          <div className="p-2.5 mx-4 mb-4 rounded-lg bg-surface-card border border-border-custom flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-primary shadow-[0_0_8px_#e11d48] animate-pulse" />
              <div className="flex flex-col">
                <span className="font-mono text-[10px] uppercase text-white font-semibold tracking-wider">
                  Engine v4.2
                </span>
                <span className="text-[10px] text-text-muted">Live Broadcast</span>
              </div>
            </div>
            <Activity className="w-3.5 h-3.5 text-text-subtle" />
          </div>
        </div>
      </aside>
    </>
  );
};
