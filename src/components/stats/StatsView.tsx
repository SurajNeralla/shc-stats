import React, { useState, useMemo } from 'react';
import { Match } from '../../types/cricket';
import { StatisticsCalculator, AggregatedPlayerStats } from '../../engine/statisticsCalculator';
import { JokerBadge } from '../common/JokerBadge';
import {
  Trophy,
  Flame,
  Zap,
  Target,
  BarChart2,
  TrendingUp,
  Award,
  Layers,
  ChevronRight
} from 'lucide-react';

interface StatsViewProps {
  match?: Match | null;
  allMatches?: Match[];
}

type StatsPageTab = 'most-runs' | 'most-wickets' | 'best-sr' | 'best-eco' | 'overview';

export const StatsView: React.FC<StatsViewProps> = ({ match, allMatches = [] }) => {
  const [activeTab, setActiveTab] = useState<StatsPageTab>('most-runs');
  const [scope, setScope] = useState<'tournament' | 'match'>(allMatches.length > 0 ? 'tournament' : 'match');
  const [selectedMatchId, setSelectedMatchId] = useState<string>(match?.id || allMatches[0]?.id || '');
  const [jokerTabs, setJokerTabs] = useState<Record<string, 'teamA' | 'teamB' | 'combined'>>({});

  // Active match for match-specific views
  const currentMatch = useMemo(() => {
    if (selectedMatchId) {
      const found = allMatches.find((m) => m.id === selectedMatchId);
      if (found) return found;
    }
    return match || allMatches[0] || null;
  }, [selectedMatchId, allMatches, match]);

  // Combined stats calculation based on scope
  const statsList = useMemo(() => {
    if (scope === 'tournament' && allMatches.length > 0) {
      const statsMap = StatisticsCalculator.calculateTournamentAggregatedStats(allMatches);
      return Object.values(statsMap);
    } else if (currentMatch) {
      const statsMap = StatisticsCalculator.calculateAggregatedStats(currentMatch);
      return Object.values(statsMap);
    }
    return [];
  }, [scope, allMatches, currentMatch]);

  // 1. Most Runs
  const mostRunsPlayers = useMemo(() => {
    return [...statsList]
      .filter((p) => p.runs > 0 || p.ballsFaced > 0)
      .sort((a, b) => b.runs - a.runs || b.strikeRate - a.strikeRate);
  }, [statsList]);

  // 2. Most Wickets
  const mostWicketsPlayers = useMemo(() => {
    return [...statsList]
      .filter((p) => p.legalBallsBowled > 0)
      .sort((a, b) => b.wickets - a.wickets || a.runsConceded - b.runsConceded || a.economy - b.economy);
  }, [statsList]);

  // 3. Best Strike Rate (Min 5 balls faced)
  const bestSrPlayers = useMemo(() => {
    return [...statsList]
      .filter((p) => p.ballsFaced >= 3)
      .sort((a, b) => b.strikeRate - a.strikeRate || b.runs - a.runs);
  }, [statsList]);

  // 4. Best Economy (Min 6 balls / 1 over bowled)
  const bestEcoPlayers = useMemo(() => {
    return [...statsList]
      .filter((p) => p.legalBallsBowled >= 6)
      .sort((a, b) => a.economy - b.economy || b.wickets - a.wickets);
  }, [statsList]);

  // Joker stats for overview
  const jokerPerformances = useMemo(() => {
    return currentMatch ? StatisticsCalculator.calculateJokerStats(currentMatch) : [];
  }, [currentMatch]);

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Top Banner & Scope Navigation */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-2xl bg-surface-card border border-border-custom shadow-xl">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/30 flex items-center justify-center text-primary font-bold">
            <BarChart2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white font-display uppercase tracking-wider">
              Cricket Statistics &amp; Records
            </h2>
            <p className="text-xs text-text-muted">
              Live tournament &amp; match leaderboards automatically updated from delivery events
            </p>
          </div>
        </div>

        {/* Scope Selector: Tournament vs Match */}
        <div className="flex items-center gap-2">
          {allMatches.length > 0 && (
            <div className="flex items-center p-1 rounded-xl bg-surface-elevated border border-border-custom text-xs">
              <button
                onClick={() => setScope('tournament')}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                  scope === 'tournament'
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-text-muted hover:text-white'
                }`}
              >
                Tournament All ({allMatches.length})
              </button>
              <button
                onClick={() => setScope('match')}
                className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
                  scope === 'match'
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-text-muted hover:text-white'
                }`}
              >
                Match Scope
              </button>
            </div>
          )}

          {scope === 'match' && allMatches.length > 1 && (
            <select
              value={selectedMatchId}
              onChange={(e) => setSelectedMatchId(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-surface-elevated border border-border-custom text-white text-xs outline-none"
            >
              {allMatches.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.teamA.shortName} vs {m.teamB.shortName} ({m.status})
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Primary Category Pages Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {[
          { id: 'most-runs', label: 'Most Runs', icon: Flame, color: 'text-amber-500' },
          { id: 'most-wickets', label: 'Most Wickets', icon: Target, color: 'text-purple-400' },
          { id: 'best-sr', label: 'Best Strike Rate', icon: Zap, color: 'text-yellow-400' },
          { id: 'best-eco', label: 'Best Economy', icon: TrendingUp, color: 'text-emerald-400' },
          { id: 'overview', label: 'Overview & Joker', icon: Layers, color: 'text-primary' }
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as StatsPageTab)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap shadow-sm ${
                isActive
                  ? 'bg-primary text-white shadow-primary/20 scale-[1.02]'
                  : 'bg-surface-card hover:bg-surface-elevated border border-border-custom text-text-muted hover:text-white'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-white' : tab.color}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* PAGE 1: MOST RUNS LEADERBOARD */}
      {activeTab === 'most-runs' && (
        <div className="bg-surface-card border border-border-custom rounded-2xl overflow-hidden shadow-xl animate-fade-in">
          <div className="p-5 border-b border-border-custom flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-500">
                <Flame className="w-5 h-5" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-white uppercase font-display tracking-wider">
                  Most Runs Leaderboard (Orange Cap)
                </h3>
                <p className="text-[11px] text-text-muted">
                  Highest run aggregates ranked by total runs scored and strike rate
                </p>
              </div>
            </div>
            <span className="font-mono text-xs px-2.5 py-1 rounded bg-surface-elevated text-amber-400 border border-amber-500/20 font-bold">
              {mostRunsPlayers.length} Batters
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border-custom bg-surface-subtle font-mono uppercase tracking-wider text-[11px] text-text-muted">
                  <th className="py-3 px-4 w-12 text-center">Rank</th>
                  <th className="py-3 px-4">Player</th>
                  <th className="py-3 px-4">Team</th>
                  <th className="py-3 px-3 text-right">Inns</th>
                  <th className="py-3 px-4 text-right text-amber-400 font-bold">Runs</th>
                  <th className="py-3 px-3 text-right">Balls</th>
                  <th className="py-3 px-3 text-right">HS</th>
                  <th className="py-3 px-3 text-right">SR</th>
                  <th className="py-3 px-3 text-right">4s</th>
                  <th className="py-3 px-4 text-right">6s</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-custom/50 font-mono">
                {mostRunsPlayers.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-10 text-center text-text-subtle font-sans italic">
                      No batting performances recorded yet.
                    </td>
                  </tr>
                ) : (
                  mostRunsPlayers.map((p, idx) => (
                    <tr
                      key={p.playerId}
                      className={`hover:bg-surface-elevated/40 transition-colors ${
                        idx === 0 ? 'bg-amber-500/5' : ''
                      }`}
                    >
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-[11px] font-bold ${
                            idx === 0
                              ? 'bg-amber-500 text-black shadow-md shadow-amber-500/30'
                              : idx === 1
                              ? 'bg-slate-300 text-black'
                              : idx === 2
                              ? 'bg-amber-700 text-white'
                              : 'text-text-subtle'
                          }`}
                        >
                          {idx + 1}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-sans font-bold text-white text-sm">
                        <div className="flex items-center gap-2">
                          <span>{p.playerName}</span>
                          {currentMatch?.jokerPlayerIds?.includes(p.playerId) && (
                            <JokerBadge size="xs" />
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-sans text-text-muted">{p.teamName}</td>
                      <td className="py-3.5 px-3 text-right text-text-muted">{p.battingInnings}</td>
                      <td className="py-3.5 px-4 text-right font-display text-base font-extrabold text-amber-400">
                        {p.runs}
                      </td>
                      <td className="py-3.5 px-3 text-right text-text-muted">{p.ballsFaced}</td>
                      <td className="py-3.5 px-3 text-right text-text">
                        {p.highestScore}
                        {p.isNotOut ? '*' : ''}
                      </td>
                      <td className="py-3.5 px-3 text-right font-bold text-text">
                        {p.strikeRate.toFixed(1)}
                      </td>
                      <td className="py-3.5 px-3 text-right text-text-muted">{p.fours}</td>
                      <td className="py-3.5 px-4 text-right font-bold text-white">{p.sixes}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PAGE 2: MOST WICKETS LEADERBOARD */}
      {activeTab === 'most-wickets' && (
        <div className="bg-surface-card border border-border-custom rounded-2xl overflow-hidden shadow-xl animate-fade-in">
          <div className="p-5 border-b border-border-custom flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="p-2 rounded-lg bg-purple-500/10 border border-purple-500/30 text-purple-400">
                <Target className="w-5 h-5" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-white uppercase font-display tracking-wider">
                  Most Wickets Leaderboard (Purple Cap)
                </h3>
                <p className="text-[11px] text-text-muted">
                  Top wicket-takers ranked by dismissals, runs conceded and economy
                </p>
              </div>
            </div>
            <span className="font-mono text-xs px-2.5 py-1 rounded bg-surface-elevated text-purple-400 border border-purple-500/20 font-bold">
              {mostWicketsPlayers.length} Bowlers
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border-custom bg-surface-subtle font-mono uppercase tracking-wider text-[11px] text-text-muted">
                  <th className="py-3 px-4 w-12 text-center">Rank</th>
                  <th className="py-3 px-4">Bowler</th>
                  <th className="py-3 px-4">Team</th>
                  <th className="py-3 px-3 text-right">Inns</th>
                  <th className="py-3 px-3 text-right">Overs</th>
                  <th className="py-3 px-3 text-right">Mdns</th>
                  <th className="py-3 px-3 text-right">Runs</th>
                  <th className="py-3 px-4 text-right text-purple-400 font-bold">Wkts</th>
                  <th className="py-3 px-4 text-right">Econ</th>
                  <th className="py-3 px-4 text-right">BBI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-custom/50 font-mono">
                {mostWicketsPlayers.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-10 text-center text-text-subtle font-sans italic">
                      No bowling spells recorded yet.
                    </td>
                  </tr>
                ) : (
                  mostWicketsPlayers.map((b, idx) => (
                    <tr
                      key={b.playerId}
                      className={`hover:bg-surface-elevated/40 transition-colors ${
                        idx === 0 ? 'bg-purple-500/5' : ''
                      }`}
                    >
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-[11px] font-bold ${
                            idx === 0
                              ? 'bg-purple-500 text-white shadow-md shadow-purple-500/30'
                              : idx === 1
                              ? 'bg-slate-300 text-black'
                              : idx === 2
                              ? 'bg-amber-700 text-white'
                              : 'text-text-subtle'
                          }`}
                        >
                          {idx + 1}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-sans font-bold text-white text-sm">
                        <div className="flex items-center gap-2">
                          <span>{b.playerName}</span>
                          {currentMatch?.jokerPlayerIds?.includes(b.playerId) && (
                            <JokerBadge size="xs" />
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-sans text-text-muted">{b.teamName}</td>
                      <td className="py-3.5 px-3 text-right text-text-muted">{b.bowlingInnings}</td>
                      <td className="py-3.5 px-3 text-right text-text">{b.overs}</td>
                      <td className="py-3.5 px-3 text-right text-text-muted">{b.maidens}</td>
                      <td className="py-3.5 px-3 text-right text-text-muted">{b.runsConceded}</td>
                      <td className="py-3.5 px-4 text-right font-display text-base font-extrabold text-purple-400">
                        {b.wickets}
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-text">
                        {b.economy.toFixed(2)}
                      </td>
                      <td className="py-3.5 px-4 text-right text-text font-semibold">
                        {b.bestBowlingFigures}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PAGE 3: BEST STRIKE RATE */}
      {activeTab === 'best-sr' && (
        <div className="bg-surface-card border border-border-custom rounded-2xl overflow-hidden shadow-xl animate-fade-in">
          <div className="p-5 border-b border-border-custom flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="p-2 rounded-lg bg-yellow-500/10 border border-yellow-500/30 text-yellow-400">
                <Zap className="w-5 h-5" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-white uppercase font-display tracking-wider">
                  Best Batting Strike Rate
                </h3>
                <p className="text-[11px] text-text-muted">
                  Power hitters sorted by scoring acceleration (minimum 3 balls faced)
                </p>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border-custom bg-surface-subtle font-mono uppercase tracking-wider text-[11px] text-text-muted">
                  <th className="py-3 px-4 w-12 text-center">Rank</th>
                  <th className="py-3 px-4">Player</th>
                  <th className="py-3 px-4">Team</th>
                  <th className="py-3 px-4 text-right text-yellow-400 font-bold">Strike Rate</th>
                  <th className="py-3 px-4 text-right">Runs</th>
                  <th className="py-3 px-4 text-right">Balls</th>
                  <th className="py-3 px-4 text-right">4s</th>
                  <th className="py-3 px-4 text-right">6s</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-custom/50 font-mono">
                {bestSrPlayers.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-text-subtle font-sans italic">
                      No qualifiers found (minimum 3 balls faced required).
                    </td>
                  </tr>
                ) : (
                  bestSrPlayers.map((p, idx) => (
                    <tr key={p.playerId} className="hover:bg-surface-elevated/40 transition-colors">
                      <td className="py-3.5 px-4 text-center">
                        <span className="font-bold text-text-subtle">{idx + 1}</span>
                      </td>
                      <td className="py-3.5 px-4 font-sans font-bold text-white text-sm">
                        {p.playerName}
                      </td>
                      <td className="py-3.5 px-4 font-sans text-text-muted">{p.teamName}</td>
                      <td className="py-3.5 px-4 text-right font-display text-base font-extrabold text-yellow-400">
                        {p.strikeRate.toFixed(2)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-white">{p.runs}</td>
                      <td className="py-3.5 px-4 text-right text-text-muted">{p.ballsFaced}</td>
                      <td className="py-3.5 px-4 text-right text-text-muted">{p.fours}</td>
                      <td className="py-3.5 px-4 text-right font-bold text-text">{p.sixes}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PAGE 4: BEST ECONOMY */}
      {activeTab === 'best-eco' && (
        <div className="bg-surface-card border border-border-custom rounded-2xl overflow-hidden shadow-xl animate-fade-in">
          <div className="p-5 border-b border-border-custom flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
                <TrendingUp className="w-5 h-5" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-white uppercase font-display tracking-wider">
                  Best Bowling Economy Rate
                </h3>
                <p className="text-[11px] text-text-muted">
                  Most economical bowlers ranked by runs per over (minimum 1 over bowled)
                </p>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border-custom bg-surface-subtle font-mono uppercase tracking-wider text-[11px] text-text-muted">
                  <th className="py-3 px-4 w-12 text-center">Rank</th>
                  <th className="py-3 px-4">Bowler</th>
                  <th className="py-3 px-4">Team</th>
                  <th className="py-3 px-4 text-right text-emerald-400 font-bold">Economy</th>
                  <th className="py-3 px-4 text-right">Overs</th>
                  <th className="py-3 px-4 text-right">Runs</th>
                  <th className="py-3 px-4 text-right">Wickets</th>
                  <th className="py-3 px-4 text-right">BBI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-custom/50 font-mono">
                {bestEcoPlayers.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-text-subtle font-sans italic">
                      No qualifiers found (minimum 1 over bowled required).
                    </td>
                  </tr>
                ) : (
                  bestEcoPlayers.map((b, idx) => (
                    <tr key={b.playerId} className="hover:bg-surface-elevated/40 transition-colors">
                      <td className="py-3.5 px-4 text-center">
                        <span className="font-bold text-text-subtle">{idx + 1}</span>
                      </td>
                      <td className="py-3.5 px-4 font-sans font-bold text-white text-sm">
                        {b.playerName}
                      </td>
                      <td className="py-3.5 px-4 font-sans text-text-muted">{b.teamName}</td>
                      <td className="py-3.5 px-4 text-right font-display text-base font-extrabold text-emerald-400">
                        {b.economy.toFixed(2)}
                      </td>
                      <td className="py-3.5 px-4 text-right text-text">{b.overs}</td>
                      <td className="py-3.5 px-4 text-right text-text-muted">{b.runsConceded}</td>
                      <td className="py-3.5 px-4 text-right font-bold text-white">{b.wickets}</td>
                      <td className="py-3.5 px-4 text-right text-text-muted">{b.bestBowlingFigures}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PAGE 5: OVERVIEW & JOKER PERFORMANCE */}
      {activeTab === 'overview' && (
        <div className="space-y-6 animate-fade-in">
          {jokerPerformances.length > 0 ? (
            <div className="p-6 rounded-2xl bg-surface-card border border-purple-500/40 space-y-4 shadow-xl">
              <div className="flex items-center gap-2 border-b border-border-custom pb-3">
                <span className="text-xl">🃏</span>
                <h3 className="text-sm font-bold text-white uppercase font-display tracking-wider">
                  Joker Player Performance (Dual Representation)
                </h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {jokerPerformances.map((jk) => (
                  <div key={jk.playerId} className="p-4 rounded-xl bg-surface-elevated border border-border-custom space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white text-sm">{jk.playerName}</span>
                        <JokerBadge size="xs" />
                      </div>
                      <span className="text-[11px] font-mono text-purple-400 font-bold">
                        {jk.combined.runs} runs • {jk.combined.wickets} wkts
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                      <div className="p-2.5 rounded-lg bg-surface-subtle border border-border-custom/50">
                        <span className="text-[10px] text-text-subtle block uppercase">For Team A</span>
                        <span className="font-bold text-white">{jk.teamAStats.runs} runs ({jk.teamAStats.ballsFaced}b)</span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-surface-subtle border border-border-custom/50">
                        <span className="text-[10px] text-text-subtle block uppercase">For Team B</span>
                        <span className="font-bold text-white">{jk.teamBStats.runs} runs ({jk.teamBStats.ballsFaced}b)</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="p-8 text-center rounded-2xl bg-surface-card border border-border-custom text-text-muted text-xs">
              No Joker players registered in this match lineup.
            </div>
          )}
        </div>
      )}
    </div>
  );
};
