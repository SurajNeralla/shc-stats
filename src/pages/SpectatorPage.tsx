import React, { useState, useEffect } from 'react';
import { useCricket } from '../context/CricketContext';
import { Match } from '../types/cricket';
import { LiveBoard } from '../components/scoring/LiveBoard';
import { ScorecardView } from '../components/scorecard/ScorecardView';
import { StatsView } from '../components/stats/StatsView';
import { CommentaryView } from '../components/commentary/CommentaryView';
import { AnalyticsView } from '../components/analytics/AnalyticsView';
import { ExportService } from '../services/exportService';
import {
  Radio,
  FileSpreadsheet,
  BarChart2,
  MessageSquare,
  TrendingUp,
  Share2,
  Check,
  MessageCircle
} from 'lucide-react';

interface SpectatorPageProps {
  matchId?: string;
  onNavigate: (view: string) => void;
}

export const SpectatorPage: React.FC<SpectatorPageProps> = ({ matchId, onNavigate }) => {
  const { activeMatch, allMatches, loadMatchById } = useCricket();
  const [tab, setTab] = useState<'live' | 'scorecard' | 'stats' | 'commentary' | 'analytics'>('live');
  const [copied, setCopied] = useState(false);

  const match: Match | null =
    (matchId ? allMatches.find((m) => m.id === matchId) : null) || activeMatch;

  useEffect(() => {
    if (matchId && (!match || match.id !== matchId)) {
      loadMatchById(matchId);
    }
  }, [matchId]);

  if (!match) {
    return (
      <div className="p-12 text-center rounded-2xl bg-surface-card border border-border-custom max-w-md mx-auto my-12 text-text-muted shadow-xl">
        <Radio className="w-12 h-12 text-primary mx-auto mb-3 animate-pulse" />
        <h3 className="text-base font-bold text-white mb-2 font-display uppercase tracking-wider">
          Connecting to Live Match...
        </h3>
        <p className="text-xs text-text-muted">Loading live spectator feed</p>
      </div>
    );
  }

  const handleCopyLink = () => {
    const url = window.location.href;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleWhatsApp = () => {
    const url = ExportService.getWhatsAppShareUrl(match);
    window.open(url, '_blank');
  };

  const tabs = [
    { id: 'live', label: 'LIVE COCKPIT', icon: Radio },
    { id: 'scorecard', label: 'SCORECARD', icon: FileSpreadsheet },
    { id: 'stats', label: 'STATS', icon: BarChart2 },
    { id: 'commentary', label: 'COMMENTARY', icon: MessageSquare },
    { id: 'analytics', label: 'ANALYTICS', icon: TrendingUp }
  ];

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-20 md:pb-8">
      {/* Spectator Broadcast Header */}
      <div className="p-5 rounded-2xl bg-surface-card border border-border-custom flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/30 text-[10px] font-mono font-bold uppercase">
              <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
              Live Spectator Feed
            </span>
            <span className="text-xs font-mono text-text-muted font-bold">• Read-only</span>
          </div>
          <h1 className="text-lg font-bold text-white font-display">
            {match.teamA.name} vs {match.teamB.name}
          </h1>
          <p className="text-xs text-text-muted">
            {match.tournamentName || match.name} • {match.venue}
          </p>
        </div>

        {/* Share buttons */}
        <div className="flex items-center gap-2 self-end sm:self-auto">
          <button
            onClick={handleWhatsApp}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-elevated hover:bg-border-custom border border-border-custom text-text-muted hover:text-white text-xs font-semibold transition-colors"
          >
            <MessageCircle className="w-3.5 h-3.5 text-primary" />
            <span>WhatsApp</span>
          </button>

          <button
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-all shadow-sm shadow-primary/25"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-white" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5 text-white" />
                <span>Share Link</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="sticky top-16 z-30 bg-surface/90 backdrop-blur-md py-2 border-b border-border-custom">
        <div className="flex items-center justify-around sm:justify-start gap-1 sm:gap-2 overflow-x-auto">
          {tabs.map((t) => {
            const Icon = t.icon;
            const isActive = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id as any)}
                className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 py-2 px-3 sm:px-4 rounded-xl text-xs font-bold tracking-wider transition-all whitespace-nowrap ${
                  isActive
                    ? 'bg-primary text-white shadow-md shadow-primary/25'
                    : 'bg-surface-card border border-border-custom text-text-muted hover:text-white hover:bg-surface-elevated'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-text-subtle'}`} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Contents - Notice isReadOnly={true} so spectators cannot modify scoring */}
      <div className="pt-2">
        {tab === 'live' && <LiveBoard match={match} isReadOnly={true} />}
        {tab === 'scorecard' && <ScorecardView match={match} />}
        {tab === 'stats' && <StatsView match={match} />}
        {tab === 'commentary' && <CommentaryView match={match} isReadOnly={true} />}
        {tab === 'analytics' && <AnalyticsView match={match} />}
      </div>
    </div>
  );
};
