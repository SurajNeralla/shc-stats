import React, { useState } from 'react';
import { useCricket } from '../context/CricketContext';
import { Match } from '../types/cricket';
import {
  History,
  Search,
  ArrowRight,
  FileText,
  Pencil,
  Trash2,
  Shield
} from 'lucide-react';
import { ExportService } from '../services/exportService';
import { EditMatchModal } from '../components/admin/EditMatchModal';
import { JokerBadge } from '../components/common/JokerBadge';

interface MatchHistoryProps {
  onNavigate: (view: string, matchId?: string) => void;
}

export const MatchHistory: React.FC<MatchHistoryProps> = ({ onNavigate }) => {
  const {
    allMatches,
    setActiveMatch,
    deleteMatch,
    updateMatch,
    isAdmin,
    switchUserRole
  } = useCricket();

  const [searchQuery, setSearchQuery] = useState('');
  const [formatFilter, setFormatFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [editingMatch, setEditingMatch] = useState<Match | null>(null);

  const filteredMatches = allMatches.filter((m) => {
    const matchesSearch =
      m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.teamA.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.teamB.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.venue.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesFormat = formatFilter === 'all' || m.format === formatFilter;
    const matchesStatus = statusFilter === 'all' || m.status === statusFilter;

    return matchesSearch && matchesFormat && matchesStatus;
  });

  const handleOpenMatch = (match: Match) => {
    setActiveMatch(match);
    onNavigate('scoring', match.id);
  };

  const handleDeleteMatch = async (matchId: string) => {
    if (confirm('Are you sure you want to permanently delete this match? This cannot be undone.')) {
      await deleteMatch(matchId);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-20 md:pb-8">
      {/* Header & Admin Rights Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-surface-card border border-border-custom shadow-lg">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-surface-elevated border border-border-custom flex items-center justify-center text-primary">
            <History className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white font-display uppercase tracking-wider">
              Match History & Archives
            </h2>
            <p className="text-[11px] text-text-muted">
              Browse, review, export scorecards, and reopen saved fixtures
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {/* Quick Admin Toggle */}
          <button
            onClick={() => switchUserRole(isAdmin ? 'scorer' : 'admin')}
            title="Toggle Admin Rights to edit or delete matches"
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
              isAdmin
                ? 'bg-primary/10 border-primary text-primary'
                : 'bg-surface-elevated border-border-custom text-text-muted hover:text-white'
            }`}
          >
            <Shield className={`w-3.5 h-3.5 ${isAdmin ? 'text-primary' : 'text-text-muted'}`} />
            <span>{isAdmin ? 'Admin Mode: ON' : 'Enable Admin Rights'}</span>
          </button>

          <span className="text-xs font-mono font-bold text-primary px-2.5 py-1 rounded-full bg-primary/10 border border-primary/20">
            {filteredMatches.length} Matches
          </span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="p-4 rounded-2xl bg-surface-card border border-border-custom shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-text-subtle absolute left-3 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search teams, tournament, venue..."
            className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-surface-elevated border border-border-custom text-white text-xs outline-none focus:border-primary placeholder:text-text-subtle transition-colors"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={formatFilter}
            onChange={(e) => setFormatFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-surface-elevated border border-border-custom text-text-muted text-xs outline-none focus:border-primary"
          >
            <option value="all">All Formats</option>
            <option value="T10">T10</option>
            <option value="T20">T20</option>
            <option value="ODI">ODI</option>
            <option value="Test">Test</option>
            <option value="Custom">Custom</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-surface-elevated border border-border-custom text-text-muted text-xs outline-none focus:border-primary"
          >
            <option value="all">All Statuses</option>
            <option value="live">Live</option>
            <option value="completed">Completed</option>
            <option value="upcoming">Upcoming</option>
            <option value="abandoned">Abandoned</option>
          </select>
        </div>
      </div>

      {/* Matches Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredMatches.length === 0 ? (
          <div className="col-span-2 p-12 text-center rounded-2xl bg-surface-card border border-border-custom text-text-muted text-xs italic">
            No matches match your current filters.
          </div>
        ) : (
          filteredMatches.map((m) => {
            const isLive = m.status === 'live';
            const inn1 = m.innings1;
            const inn2 = m.innings2;

            return (
              <div
                key={m.id}
                className="p-5 rounded-2xl bg-surface-card border border-border-custom hover:border-primary/40 transition-all space-y-4 flex flex-col justify-between shadow-lg group"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-text-muted mb-2">
                    <span className="font-semibold text-white truncate max-w-[200px]">
                      {m.tournamentName || m.name}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {m.jokerPlayerIds && m.jokerPlayerIds.length > 0 && (
                        <JokerBadge size="xs" />
                      )}
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          isLive
                            ? 'bg-primary/10 text-primary border border-primary/30'
                            : 'bg-surface-elevated text-text-muted'
                        }`}
                      >
                        {m.status}
                      </span>
                    </div>
                  </div>

                  {/* Team Scores */}
                  <div className="space-y-2 py-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white text-xs">{m.teamA.name}</span>
                      <span className="font-mono text-xs font-bold text-white">
                        {inn1.battingTeamId === m.teamA.id
                          ? `${inn1.totalRuns}/${inn1.totalWickets} (${inn1.oversFormatted} ov)`
                          : inn2?.battingTeamId === m.teamA.id
                          ? `${inn2.totalRuns}/${inn2.totalWickets} (${inn2.oversFormatted} ov)`
                          : '-'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white text-xs">{m.teamB.name}</span>
                      <span className="font-mono text-xs font-bold text-white">
                        {inn1.battingTeamId === m.teamB.id
                          ? `${inn1.totalRuns}/${inn1.totalWickets} (${inn1.oversFormatted} ov)`
                          : inn2?.battingTeamId === m.teamB.id
                          ? `${inn2.totalRuns}/${inn2.totalWickets} (${inn2.oversFormatted} ov)`
                          : 'Yet to bat'}
                      </span>
                    </div>
                  </div>

                  <p className="p-2 rounded-xl bg-surface-subtle text-[11px] text-text-muted font-medium border border-border-custom/40">
                    {m.result?.summary || 'Match in progress'}
                  </p>

                  <div className="flex items-center gap-3 text-[10px] text-text-subtle mt-2 font-mono">
                    <span>{m.venue}</span>
                    <span>•</span>
                    <span>{m.date}</span>
                    <span>•</span>
                    <span>{m.format}</span>
                  </div>
                </div>

                {/* Footer Actions + Admin Rights */}
                <div className="pt-3 border-t border-border-custom flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => ExportService.generateMatchPdf(m)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-surface-elevated hover:bg-border-custom border border-border-custom text-text-muted hover:text-white text-xs font-semibold transition-colors"
                    >
                      <FileText className="w-3.5 h-3.5 text-text-muted" />
                      <span>PDF</span>
                    </button>

                    {/* Admin: Edit Match Button */}
                    {isAdmin && (
                      <button
                        onClick={() => setEditingMatch(m)}
                        title="Admin: Edit Match"
                        className="p-1.5 rounded-lg bg-surface-elevated hover:bg-border-custom border border-border-custom text-text-muted hover:text-white transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {/* Admin: Delete Match Button */}
                    {isAdmin && (
                      <button
                        onClick={() => handleDeleteMatch(m.id)}
                        title="Admin: Delete Match Permanently"
                        className="p-1.5 rounded-lg bg-surface-elevated hover:bg-primary/20 border border-border-custom text-text-muted hover:text-primary transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <button
                    onClick={() => handleOpenMatch(m)}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-all shadow-md shadow-primary/25 active:scale-95"
                  >
                    <span>Open Scorecard</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Edit Match Admin Modal */}
      {editingMatch && (
        <EditMatchModal
          match={editingMatch}
          isOpen={!!editingMatch}
          onClose={() => setEditingMatch(null)}
          onSave={async (updates) => {
            await updateMatch(editingMatch.id, updates);
            setEditingMatch(null);
          }}
        />
      )}
    </div>
  );
};
