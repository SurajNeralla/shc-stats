import React, { useState } from 'react';
import { useCricket } from '../context/CricketContext';
import { LiveBoard } from '../components/scoring/LiveBoard';
import { ScorecardView } from '../components/scorecard/ScorecardView';
import { StatsView } from '../components/stats/StatsView';
import { CommentaryView } from '../components/commentary/CommentaryView';
import { AnalyticsView } from '../components/analytics/AnalyticsView';
import {
  Radio,
  FileSpreadsheet,
  BarChart2,
  MessageSquare,
  TrendingUp,
  Share2,
  ExternalLink,
  ChevronLeft,
  Check,
  Pencil,
  Trash2
} from 'lucide-react';
import { EditMatchModal } from '../components/admin/EditMatchModal';

interface LiveScoringProps {
  onNavigate: (view: string, matchId?: string) => void;
  isSpectatorMode?: boolean;
}

export const LiveScoring: React.FC<LiveScoringProps> = ({
  onNavigate,
  isSpectatorMode = false
}) => {
  const {
    activeMatch,
    currentUser,
    isAdmin,
    updateMatch,
    deleteMatch
  } = useCricket();
  const [matchTab, setMatchTab] = useState<'live' | 'scorecard' | 'stats' | 'commentary' | 'analytics'>('live');
  const [copied, setCopied] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  if (!activeMatch) {
    return (
      <div className="p-12 text-center rounded-2xl bg-surface-card border border-border-custom max-w-md mx-auto my-12 shadow-xl">
        <Radio className="w-12 h-12 text-text-subtle mx-auto mb-3" />
        <h3 className="text-base font-extrabold text-white mb-1">No Active Match Selected</h3>
        <p className="text-xs text-text-muted mb-5">
          Select an ongoing match or launch a brand new cricket fixture.
        </p>
        <button
          onClick={() => onNavigate('new-match')}
          className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-xs shadow-md shadow-primary/25 transition-all"
        >
          Create New Match
        </button>
      </div>
    );
  }

  const isScorer =
    !isSpectatorMode &&
    (currentUser.role === 'scorer' ||
      currentUser.role === 'creator' ||
      currentUser.role === 'admin');

  const handleCopyShareLink = () => {
    const url = `${window.location.origin}/#/match/${activeMatch.id}/live`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const tabs = [
    { id: 'live', label: 'LIVE COCKPIT', icon: Radio },
    { id: 'scorecard', label: 'SCORECARD', icon: FileSpreadsheet },
    { id: 'stats', label: 'STATS', icon: BarChart2 },
    { id: 'commentary', label: 'COMMENTARY', icon: MessageSquare },
    { id: 'analytics', label: 'ANALYTICS', icon: TrendingUp }
  ];

  return (
    <div className="space-y-6 pb-20 md:pb-8">
      {/* Top Match Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-surface-card border border-border-custom shadow-lg">
        <div className="flex items-center gap-3">
          <button
            onClick={() => onNavigate('dashboard')}
            className="p-2 rounded-xl bg-surface-elevated hover:bg-border-custom border border-border-custom text-text-muted hover:text-white transition-colors"
            title="Back to Dashboard"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-white text-sm tracking-wide">
                {activeMatch.teamA.shortName} vs {activeMatch.teamB.shortName}
              </span>
              <span className="text-[10px] uppercase font-bold font-mono px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
                {activeMatch.format}
              </span>
            </div>
            <p className="text-[11px] text-text-muted truncate max-w-xs sm:max-w-md">
              {activeMatch.name} • {activeMatch.venue}
            </p>
          </div>
        </div>

        {/* Share & Spectator Link Buttons */}
        <div className="flex items-center gap-2 self-end sm:self-auto">
          <button
            onClick={handleCopyShareLink}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-elevated hover:bg-border-custom border border-border-custom text-text-muted hover:text-white text-xs font-semibold transition-colors"
            title="Copy Spectator Link"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-primary" />
                <span className="text-primary font-bold">Copied!</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5 text-text-subtle" />
                <span>Share Link</span>
              </>
            )}
          </button>

          {!isSpectatorMode && (
            <button
              onClick={() => onNavigate('spectator', activeMatch.id)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-primary/10 hover:bg-primary/20 border border-primary/30 text-primary text-xs font-bold transition-colors"
              title="Preview Spectator View"
            >
              <ExternalLink className="w-3.5 h-3.5 text-primary" />
              <span>Spectator View</span>
            </button>
          )}

          {/* Admin Rights: Edit & Delete Match */}
          {isAdmin && (
            <div className="flex items-center gap-1 pl-1 border-l border-border-custom">
              <button
                onClick={() => setShowEditModal(true)}
                title="Admin: Edit Match Details"
                className="p-1.5 rounded-lg bg-surface-elevated hover:bg-border-custom text-text-muted hover:text-white border border-border-custom transition-colors"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={async () => {
                  if (confirm(`Permanently delete "${activeMatch.name}"?`)) {
                    await deleteMatch(activeMatch.id);
                    onNavigate('dashboard');
                  }
                }}
                title="Admin: Delete Match Permanently"
                className="p-1.5 rounded-lg bg-surface-elevated hover:bg-primary/20 text-text-muted hover:text-primary border border-border-custom transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Five Main Match Tabs Navigation */}
      <div className="sticky top-16 z-30 bg-surface/90 backdrop-blur-md py-2 border-b border-border-custom">
        <div className="flex items-center justify-around sm:justify-start gap-1 sm:gap-2 max-w-7xl mx-auto overflow-x-auto">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = matchTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setMatchTab(tab.id as any)}
                className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 py-2 px-3.5 rounded-xl text-xs font-bold tracking-wider transition-all whitespace-nowrap ${
                  isActive
                    ? 'bg-primary text-white shadow-md shadow-primary/25'
                    : 'bg-surface-card border border-border-custom text-text-muted hover:text-white hover:bg-surface-elevated'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-text-subtle'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Contents */}
      <div className="pt-2">
        {matchTab === 'live' && (
          <LiveBoard match={activeMatch} isReadOnly={!isScorer} />
        )}
        {matchTab === 'scorecard' && (
          <ScorecardView match={activeMatch} />
        )}
        {matchTab === 'stats' && (
          <StatsView match={activeMatch} />
        )}
        {matchTab === 'commentary' && (
          <CommentaryView match={activeMatch} />
        )}
        {matchTab === 'analytics' && (
          <AnalyticsView match={activeMatch} />
        )}
      </div>

      {/* Admin: Edit Match Details Modal */}
      {showEditModal && activeMatch && (
        <EditMatchModal
          match={activeMatch}
          isOpen={showEditModal}
          onClose={() => setShowEditModal(false)}
          onSave={async (updates) => {
            await updateMatch(activeMatch.id, updates);
            setShowEditModal(false);
          }}
        />
      )}
    </div>
  );
};
