import React from 'react';
import { Match } from '../../types/cricket';
import { Trophy, CheckCircle, ArrowRight, LayoutDashboard, Share2 } from 'lucide-react';

interface WinnerAnnouncementModalProps {
  match: Match | null;
  onClose: () => void;
  onNavigateToDashboard: () => void;
  onNavigateToScorecard?: () => void;
}

export const WinnerAnnouncementModal: React.FC<WinnerAnnouncementModalProps> = ({
  match,
  onClose,
  onNavigateToDashboard,
  onNavigateToScorecard
}) => {
  if (!match || !match.result?.isCompleted) return null;

  const winnerTeam =
    match.result.winnerTeamId === match.teamA.id
      ? match.teamA
      : match.result.winnerTeamId === match.teamB.id
      ? match.teamB
      : null;

  const inn1 = match.innings1;
  const inn2 = match.innings2;
  const inn1BattingTeam = inn1.battingTeamId === match.teamA.id ? match.teamA : match.teamB;
  const inn2BattingTeam = inn2
    ? inn2.battingTeamId === match.teamA.id
      ? match.teamA
      : match.teamB
    : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
      <div className="w-full max-w-lg rounded-3xl bg-surface-card border-2 border-primary/40 p-6 md:p-8 space-y-6 shadow-2xl relative overflow-hidden text-center">
        {/* Glow ambient background */}
        <div className="absolute -top-24 -left-24 w-48 h-48 bg-primary/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-primary/20 rounded-full blur-3xl pointer-events-none" />

        {/* Trophy icon */}
        <div className="relative mx-auto w-20 h-20 rounded-2xl bg-primary/10 border-2 border-primary/40 flex items-center justify-center text-primary shadow-lg shadow-primary/25">
          <Trophy className="w-10 h-10 animate-bounce" />
        </div>

        {/* Title */}
        <div className="space-y-1 relative">
          <span className="font-mono text-xs uppercase tracking-widest text-primary font-bold">
            MATCH CONCLUDED • OFFICIAL RESULT
          </span>
          <h2 className="font-display text-2xl md:text-3xl font-extrabold text-white uppercase tracking-tight">
            {winnerTeam ? `${winnerTeam.name} Victorious!` : 'Match Drawn / Tied!'}
          </h2>
          <p className="text-sm font-semibold text-text-muted mt-1">
            {match.result.summary || `${match.result.winnerTeamName} won by ${match.result.margin}`}
          </p>
        </div>

        {/* Innings Summary Cards */}
        <div className="grid grid-cols-2 gap-3 text-left">
          {/* Innings 1 */}
          <div className="p-3.5 rounded-xl bg-surface-elevated border border-border-custom space-y-1">
            <span className="text-[10px] font-mono uppercase text-text-subtle font-bold block">
              1st Innings • {inn1BattingTeam.shortName}
            </span>
            <div className="font-display text-xl font-bold text-white">
              {inn1.totalRuns}/{inn1.totalWickets}
            </div>
            <span className="text-[11px] font-mono text-text-muted">
              {inn1.oversFormatted} overs
            </span>
          </div>

          {/* Innings 2 */}
          {inn2 && inn2BattingTeam ? (
            <div className="p-3.5 rounded-xl bg-surface-elevated border border-border-custom space-y-1">
              <span className="text-[10px] font-mono uppercase text-text-subtle font-bold block">
                2nd Innings • {inn2BattingTeam.shortName}
              </span>
              <div className="font-display text-xl font-bold text-white">
                {inn2.totalRuns}/{inn2.totalWickets}
              </div>
              <span className="text-[11px] font-mono text-text-muted">
                {inn2.oversFormatted} overs
              </span>
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-surface-elevated border border-border-custom space-y-1 flex items-center justify-center text-text-subtle text-xs">
              2nd Innings not required
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            onClick={() => {
              onClose();
              onNavigateToDashboard();
            }}
            className="w-full sm:w-auto flex-1 py-3 px-5 rounded-xl bg-primary hover:bg-primary-hover active:scale-95 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-md shadow-primary/30"
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>Go to Dashboard (Completed Matches)</span>
          </button>

          {onNavigateToScorecard && (
            <button
              onClick={() => {
                onClose();
                onNavigateToScorecard();
              }}
              className="w-full sm:w-auto py-3 px-4 rounded-xl bg-surface-elevated hover:bg-surface-subtle text-text hover:text-white border border-border-custom font-semibold text-xs transition-all"
            >
              Full Scorecard
            </button>
          )}

          <button
            onClick={onClose}
            className="w-full sm:w-auto py-3 px-4 rounded-xl bg-surface-subtle hover:bg-surface-elevated text-text-muted text-xs font-semibold border border-border-custom transition-all"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
