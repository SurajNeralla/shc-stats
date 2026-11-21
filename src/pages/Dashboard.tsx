import React, { useState, useEffect, useMemo } from 'react';
import { useCricket } from '../context/CricketContext';
import { Match, Team, Player } from '../types/cricket';
import {
  PlusCircle,
  Pencil,
  Trash2,
  Tv,
  CheckCircle,
  FileDown,
  ArrowRight,
  RefreshCw,
  Trophy,
  AlertCircle
} from 'lucide-react';
import { EditMatchModal } from '../components/admin/EditMatchModal';
import { ExportService } from '../services/exportService';
import { TeamService } from '../services/teamService';
import { PlayerService } from '../services/playerService';

interface DashboardProps {
  onNavigate: (view: string, matchId?: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  const {
    allMatches,
    activeMatch,
    setActiveMatch,
    deleteMatch,
    updateMatch,
    isAdmin
  } = useCricket();

  const [filter, setFilter] = useState<'all' | 'live' | 'completed'>('all');
  const [editingMatch, setEditingMatch] = useState<Match | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);

  // Load real teams & players dynamically
  useEffect(() => {
    let isMounted = true;
    const loadData = async () => {
      try {
        const [loadedTeams, loadedPlayers] = await Promise.all([
          TeamService.getTeams(),
          PlayerService.getAllPlayers()
        ]);
        if (isMounted) {
          setTeams(loadedTeams);
          setPlayers(loadedPlayers);
        }
      } catch (e) {
        console.error('Failed to load teams or players:', e);
      }
    };
    loadData();
    return () => {
      isMounted = false;
    };
  }, [allMatches]);

  // Derived match lists
  const liveMatches = allMatches.filter((m) => m.status === 'live');
  const completedMatches = allMatches.filter((m) => m.status === 'completed');

  const filteredMatches = allMatches.filter((m) => {
    if (filter === 'live') return m.status === 'live';
    if (filter === 'completed') return m.status === 'completed';
    return true;
  });

  // Calculate unique teams and players across all matches + saved database
  const totalTeamsCount = useMemo(() => {
    const teamSet = new Set<string>();
    teams.forEach((t) => teamSet.add(t.id));
    allMatches.forEach((m) => {
      if (m.teamA?.id) teamSet.add(m.teamA.id);
      if (m.teamB?.id) teamSet.add(m.teamB.id);
    });
    return teamSet.size || teams.length;
  }, [teams, allMatches]);

  const totalPlayersCount = useMemo(() => {
    const playerSet = new Set<string>();
    players.forEach((p) => playerSet.add(p.id));
    teams.forEach((t) => t.players?.forEach((p) => playerSet.add(p.id)));
    allMatches.forEach((m) => {
      m.teamA?.players?.forEach((p) => playerSet.add(p.id));
      m.teamB?.players?.forEach((p) => playerSet.add(p.id));
    });
    return playerSet.size || players.length;
  }, [players, teams, allMatches]);

  // Dynamically compute Tournament Leaders across all matches
  const { topBatsman, topBowler } = useMemo(() => {
    const battingMap: Record<
      string,
      {
        id: string;
        name: string;
        teamName: string;
        runs: number;
        balls: number;
        fours: number;
        sixes: number;
        highScore: number;
      }
    > = {};

    const bowlingMap: Record<
      string,
      {
        id: string;
        name: string;
        teamName: string;
        wickets: number;
        runsConceded: number;
        legalBalls: number;
        bestW: number;
        bestR: number;
      }
    > = {};

    allMatches.forEach((m) => {
      const inns = [m.innings1, m.innings2].filter(Boolean);
      inns.forEach((inn) => {
        if (!inn) return;
        const bTeam = inn.battingTeamId === m.teamA.id ? m.teamA : m.teamB;
        const fTeam = inn.battingTeamId === m.teamA.id ? m.teamB : m.teamA;

        // Process batting stats
        Object.values(inn.battingStats || {}).forEach((b) => {
          if (!battingMap[b.playerId]) {
            battingMap[b.playerId] = {
              id: b.playerId,
              name: b.playerName,
              teamName: bTeam?.name || 'Squad',
              runs: 0,
              balls: 0,
              fours: 0,
              sixes: 0,
              highScore: 0
            };
          }
          battingMap[b.playerId].runs += b.runs || 0;
          battingMap[b.playerId].balls += b.ballsFaced || 0;
          battingMap[b.playerId].fours += b.fours || 0;
          battingMap[b.playerId].sixes += b.sixes || 0;
          if (b.runs > battingMap[b.playerId].highScore) {
            battingMap[b.playerId].highScore = b.runs;
          }
        });

        // Process bowling stats
        Object.values(inn.bowlingStats || {}).forEach((bw) => {
          if (!bowlingMap[bw.playerId]) {
            bowlingMap[bw.playerId] = {
              id: bw.playerId,
              name: bw.playerName,
              teamName: fTeam?.name || 'Squad',
              wickets: 0,
              runsConceded: 0,
              legalBalls: 0,
              bestW: 0,
              bestR: 999
            };
          }
          bowlingMap[bw.playerId].wickets += bw.wickets || 0;
          bowlingMap[bw.playerId].runsConceded += bw.runsConceded || 0;
          bowlingMap[bw.playerId].legalBalls += bw.legalBallsBowled || 0;

          if (
            bw.wickets > bowlingMap[bw.playerId].bestW ||
            (bw.wickets === bowlingMap[bw.playerId].bestW &&
              bw.runsConceded < bowlingMap[bw.playerId].bestR)
          ) {
            bowlingMap[bw.playerId].bestW = bw.wickets;
            bowlingMap[bw.playerId].bestR = bw.runsConceded;
          }
        });
      });
    });

    const batsmenList = Object.values(battingMap).sort((a, b) => b.runs - a.runs);
    const bowlersList = Object.values(bowlingMap).sort((a, b) => {
      if (b.wickets !== a.wickets) return b.wickets - a.wickets;
      return a.runsConceded - b.runsConceded;
    });

    const bestBatter = batsmenList[0] || null;
    const bestBowler = bowlersList[0] || null;

    return {
      topBatsman: bestBatter
        ? {
            name: bestBatter.name,
            team: bestBatter.teamName,
            runs: bestBatter.runs,
            strikeRate:
              bestBatter.balls > 0
                ? ((bestBatter.runs / bestBatter.balls) * 100).toFixed(1)
                : '0.0',
            highScore: bestBatter.highScore
          }
        : null,
      topBowler: bestBowler
        ? {
            name: bestBowler.name,
            team: bestBowler.teamName,
            wickets: bestBowler.wickets,
            economy:
              bestBowler.legalBalls > 0
                ? ((bestBowler.runsConceded / bestBowler.legalBalls) * 6).toFixed(2)
                : '0.00',
            bestSpell:
              bestBowler.bestW > 0
                ? `${bestBowler.bestW}/${bestBowler.bestR}`
                : bestBowler.wickets > 0
                ? `${bestBowler.wickets}/${bestBowler.runsConceded}`
                : '0/0'
          }
        : null
    };
  }, [allMatches]);

  // Featured match priority: first live match -> activeMatch -> most recent completed match -> allMatches[0]
  const featuredMatch: Match | undefined =
    liveMatches.length > 0 ? liveMatches[0] : (activeMatch || completedMatches[0] || allMatches[0]);

  const isFeaturedConcluded = Boolean(
    featuredMatch && (featuredMatch.status === 'completed' || featuredMatch.result?.isCompleted)
  );

  const handleOpenMatch = (match: Match) => {
    setActiveMatch(match);
    onNavigate('scoring', match.id);
  };

  // Featured match calculations
  const featuredInn = featuredMatch
    ? featuredMatch.currentInningsNumber === 1
      ? featuredMatch.innings1
      : featuredMatch.innings2 || featuredMatch.innings1
    : null;

  const featuredBattingTeam =
    featuredMatch && featuredInn
      ? featuredInn.battingTeamId === featuredMatch.teamA.id
        ? featuredMatch.teamA
        : featuredMatch.teamB
      : null;

  const featuredBowlingTeam =
    featuredMatch && featuredInn
      ? featuredInn.battingTeamId === featuredMatch.teamA.id
        ? featuredMatch.teamB
        : featuredMatch.teamA
      : null;

  const featuredStriker =
    featuredMatch && featuredInn && featuredBattingTeam
      ? featuredBattingTeam.players.find((p) => p.id === featuredInn.currentStrikerId)
      : null;

  const featuredNonStriker =
    featuredMatch && featuredInn && featuredBattingTeam
      ? featuredBattingTeam.players.find((p) => p.id === featuredInn.currentNonStrikerId)
      : null;

  const featuredBowler =
    featuredMatch && featuredInn && featuredBowlingTeam
      ? featuredBowlingTeam.players.find((p) => p.id === featuredInn.currentBowlerId)
      : null;

  const featuredStrikerStats =
    featuredInn && featuredStriker
      ? featuredInn.battingStats[featuredStriker.id]
      : null;

  const featuredNonStrikerStats =
    featuredInn && featuredNonStriker
      ? featuredInn.battingStats[featuredNonStriker.id]
      : null;

  const featuredBowlerStats =
    featuredInn && featuredBowler
      ? featuredInn.bowlingStats[featuredBowler.id]
      : null;

  const featuredCrr =
    featuredInn && featuredInn.legalDeliveries > 0
      ? ((featuredInn.totalRuns / featuredInn.legalDeliveries) * 6).toFixed(2)
      : '0.00';

  const isSecondInnings = featuredMatch?.currentInningsNumber === 2;
  const featuredTarget =
    featuredMatch && isSecondInnings
      ? featuredMatch.innings1.totalRuns + 1
      : (featuredMatch?.innings1.totalRuns || 0) + 1;

  const featuredRemRuns =
    featuredInn && isSecondInnings
      ? Math.max(0, featuredTarget - featuredInn.totalRuns)
      : 0;

  const featuredTotalBalls = (featuredMatch?.settings.totalOvers || 20) * 6;
  const featuredRemBalls =
    featuredInn && isSecondInnings
      ? Math.max(0, featuredTotalBalls - featuredInn.legalDeliveries)
      : 0;

  const featuredRrr =
    isSecondInnings && featuredRemBalls > 0
      ? ((featuredRemRuns / featuredRemBalls) * 6).toFixed(2)
      : '0.00';

  const handleExportData = () => {
    if (featuredMatch) {
      ExportService.generateMatchPdf(featuredMatch);
    } else if (allMatches.length > 0) {
      ExportService.generateMatchPdf(allMatches[0]);
    } else {
      alert('No matches available to export.');
    }
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Welcome Banner (Airy & Clean) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-2">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-primary" />
            <span className="font-mono text-xs text-primary uppercase tracking-wider font-semibold">
              Broadcasting Hub
            </span>
          </div>
          <h1 className="font-display text-3xl font-bold text-white tracking-tight">
            Match Operations
          </h1>
          <p className="text-sm text-text-muted">
            Real-time match telemetry, scoring, and tournament statistics.
          </p>
        </div>

        <div>
          <button
            onClick={() => onNavigate('new-match')}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary hover:bg-primary-hover text-white text-sm font-semibold rounded-lg shadow-[0_0_20px_rgba(225,29,72,0.35)] transition-all active:scale-95"
          >
            <PlusCircle className="w-4 h-4 text-white" />
            <span>+ Create New Match</span>
          </button>
        </div>
      </div>

      {/* 4 Simple KPI Statistics (Generous padding & clean typography) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* KPI 1 */}
        <div className="bg-surface-card rounded-xl p-5 border border-border-custom flex flex-col justify-between shadow-sm">
          <div className="flex items-center justify-between text-text-muted">
            <span className="font-mono text-xs uppercase tracking-wider">Matches Played</span>
            <span className="material-symbols-outlined text-lg">sports_cricket</span>
          </div>
          <div className="my-3">
            <span className="font-display text-3xl font-bold text-white">
              {allMatches.length}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs text-text-muted">
            <span>{completedMatches.length} completed</span>
            <span className="text-primary font-mono font-medium">
              {allMatches.length > 0
                ? `${Math.round((completedMatches.length / allMatches.length) * 100)}% concluded`
                : 'Ready'}
            </span>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="bg-surface-card rounded-xl p-5 border border-border-custom flex flex-col justify-between shadow-sm">
          <div className="flex items-center justify-between text-text-muted">
            <span className="font-mono text-xs uppercase tracking-wider">Active Broadcasts</span>
            <span
              className={`w-2 h-2 rounded-full ${
                liveMatches.length > 0 ? 'bg-primary animate-pulse' : 'bg-text-subtle/50'
              }`}
            />
          </div>
          <div className="my-3">
            <span
              className={`font-display text-3xl font-bold ${
                liveMatches.length > 0 ? 'text-primary' : 'text-text-muted'
              }`}
            >
              {liveMatches.length}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs text-text-muted">
            <span>{liveMatches.length > 0 ? 'Live streaming' : 'No active streams'}</span>
            <span className="text-white font-mono">
              {liveMatches.length > 0 ? '100% Signal' : 'Standby'}
            </span>
          </div>
        </div>

        {/* KPI 3 */}
        <div className="bg-surface-card rounded-xl p-5 border border-border-custom flex flex-col justify-between shadow-sm">
          <div className="flex items-center justify-between text-text-muted">
            <span className="font-mono text-xs uppercase tracking-wider">Registered Teams</span>
            <span className="material-symbols-outlined text-lg">groups</span>
          </div>
          <div className="my-3">
            <span className="font-display text-3xl font-bold text-white">
              {totalTeamsCount}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs text-text-muted">
            <span>In tournament</span>
            <span className="text-text-subtle font-mono">Verified</span>
          </div>
        </div>

        {/* KPI 4 */}
        <div className="bg-surface-card rounded-xl p-5 border border-border-custom flex flex-col justify-between shadow-sm">
          <div className="flex items-center justify-between text-text-muted">
            <span className="font-mono text-xs uppercase tracking-wider">Active Players</span>
            <span className="material-symbols-outlined text-lg">badge</span>
          </div>
          <div className="my-3">
            <span className="font-display text-3xl font-bold text-white">
              {totalPlayersCount}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs text-text-muted">
            <span>Rosters confirmed</span>
            <span className="text-primary font-mono">DRS Reg</span>
          </div>
        </div>
      </div>

      {/* Main Layout: Live Fixture & Recent Matches (Left 8 cols), Tournament Leaders (Right 4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* ================= Left Column (8 cols) ================= */}
        <div className="lg:col-span-8 space-y-8">
          {/* Live Match Operations Card */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="font-display font-semibold text-lg text-white">
                  Live Broadcast
                </span>
                {featuredMatch?.status === 'live' ? (
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-primary/10 text-primary border border-primary/20 uppercase tracking-wide">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                    Live
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-surface-elevated text-text-muted border border-border-custom uppercase tracking-wide">
                    {featuredMatch ? 'Featured Match' : 'Standby'}
                  </span>
                )}
              </div>
              <span className="text-xs text-text-muted font-mono">
                {featuredMatch?.venue || 'No fixture venue active'}
              </span>
            </div>

            {/* Match Concluded Announcement Card or Live Broadcast Card */}
            {featuredMatch && isFeaturedConcluded ? (
              <div className="bg-surface-card rounded-2xl border-2 border-primary/30 p-6 md:p-8 space-y-6 shadow-xl relative overflow-hidden">
                <div className="flex flex-wrap items-center justify-between text-xs pb-4 border-b border-border-custom gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-primary/20 text-primary border border-primary/40 font-mono text-[11px] font-bold uppercase tracking-wider">
                      🏆 Match Concluded
                    </span>
                    <span className="font-medium text-white">
                      {featuredMatch.tournamentName || featuredMatch.name} ({featuredMatch.format})
                    </span>
                  </div>
                  <span className="font-mono text-xs text-text-muted">{featuredMatch.venue || 'Stadium'}</span>
                </div>

                {/* Winner Callout */}
                <div className="p-5 rounded-2xl bg-primary/10 border border-primary/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <span className="text-[10px] font-mono uppercase text-primary font-bold tracking-wider block">
                      OFFICIAL TOURNAMENT RESULT
                    </span>
                    <h3 className="font-display text-xl md:text-2xl font-bold text-white uppercase tracking-tight">
                      {featuredMatch.result?.summary || `${featuredMatch.result?.winnerTeamName || 'Winner'} won by ${featuredMatch.result?.margin || 'runs'}`}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleOpenMatch(featuredMatch)}
                      className="px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-all shadow-md shadow-primary/30"
                    >
                      View Full Scorecard
                    </button>
                    <button
                      onClick={() => onNavigate('spectator', featuredMatch.id)}
                      className="px-3 py-2 rounded-xl bg-surface-elevated hover:bg-surface-subtle text-text text-xs font-semibold border border-border-custom transition-all"
                    >
                      Overlay
                    </button>
                  </div>
                </div>

                {/* Scores Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-surface-subtle border border-border-custom flex items-center justify-between">
                    <div>
                      <span className="font-mono text-[10px] text-text-subtle uppercase block">{featuredMatch.teamA.name}</span>
                      <span className="font-display text-2xl font-bold text-white">
                        {featuredMatch.innings1.battingTeamId === featuredMatch.teamA.id
                          ? `${featuredMatch.innings1.totalRuns}/${featuredMatch.innings1.totalWickets}`
                          : featuredMatch.innings2
                          ? `${featuredMatch.innings2.totalRuns}/${featuredMatch.innings2.totalWickets}`
                          : 'Yet to bat'}
                      </span>
                    </div>
                    <span className="text-xs font-mono text-text-muted">
                      {featuredMatch.innings1.battingTeamId === featuredMatch.teamA.id
                        ? `${featuredMatch.innings1.oversFormatted} ov`
                        : featuredMatch.innings2
                        ? `${featuredMatch.innings2.oversFormatted} ov`
                        : ''}
                    </span>
                  </div>

                  <div className="p-4 rounded-xl bg-surface-subtle border border-border-custom flex items-center justify-between">
                    <div>
                      <span className="font-mono text-[10px] text-text-subtle uppercase block">{featuredMatch.teamB.name}</span>
                      <span className="font-display text-2xl font-bold text-white">
                        {featuredMatch.innings1.battingTeamId === featuredMatch.teamB.id
                          ? `${featuredMatch.innings1.totalRuns}/${featuredMatch.innings1.totalWickets}`
                          : featuredMatch.innings2
                          ? `${featuredMatch.innings2.totalRuns}/${featuredMatch.innings2.totalWickets}`
                          : 'Yet to bat'}
                      </span>
                    </div>
                    <span className="text-xs font-mono text-text-muted">
                      {featuredMatch.innings1.battingTeamId === featuredMatch.teamB.id
                        ? `${featuredMatch.innings1.oversFormatted} ov`
                        : featuredMatch.innings2
                        ? `${featuredMatch.innings2.oversFormatted} ov`
                        : ''}
                    </span>
                  </div>
                </div>
              </div>
            ) : featuredMatch && featuredInn && featuredBattingTeam && featuredBowlingTeam ? (
              <div className="bg-surface-card rounded-2xl border border-border-custom p-6 md:p-8 space-y-6 shadow-xl">
                {/* Header Meta */}
                <div className="flex flex-wrap items-center justify-between text-xs pb-4 border-b border-border-custom gap-2">
                  <span className="font-medium text-white">
                    {featuredMatch.tournamentName || featuredMatch.name} • Innings{' '}
                    {featuredMatch.currentInningsNumber} ({featuredMatch.format})
                  </span>
                  <div className="flex items-center gap-3 font-mono text-text-muted">
                    <span>
                      CRR: <strong className="text-white">{featuredCrr}</strong>
                    </span>
                    {isSecondInnings && (
                      <>
                        <span>•</span>
                        <span>
                          REQ: <strong className="text-primary">{featuredRrr}</strong>
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {/* Match Center Scores */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 py-2">
                  {/* Team 1 / Current Batting */}
                  <div className="flex items-center gap-4">
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center font-display font-bold text-white text-lg shadow-sm"
                      style={{
                        backgroundColor: featuredBattingTeam.primaryColor || '#181E2E'
                      }}
                    >
                      {featuredBattingTeam.shortName?.slice(0, 3) || 'BAT'}
                    </div>
                    <div>
                      <h3 className="font-display font-bold text-white text-lg">
                        {featuredBattingTeam.name}
                      </h3>
                      <p className="text-xs text-text-muted">
                        {isSecondInnings
                          ? `Chasing target of ${featuredTarget}`
                          : `1st Innings in progress`}
                      </p>
                    </div>
                  </div>

                  {/* Central Big Score */}
                  <div className="text-left md:text-center space-y-1">
                    <div className="flex items-baseline md:justify-center gap-3">
                      <span className="font-display text-4xl sm:text-5xl font-extrabold text-white tracking-tight">
                        {featuredInn.totalRuns}/{featuredInn.totalWickets}
                      </span>
                      <span className="font-mono text-base text-text-muted">
                        ({featuredInn.oversFormatted} ov)
                      </span>
                    </div>
                    <span className="inline-block px-3 py-1 rounded-md bg-primary/10 border border-primary/30 text-primary font-mono text-xs font-semibold">
                      {isSecondInnings ? (
                        featuredRemRuns > 0 ? (
                          `Need ${featuredRemRuns} runs from ${featuredRemBalls} balls`
                        ) : (
                          'Target Achieved!'
                        )
                      ) : (
                        `Projected: ${
                          Math.round(Number(featuredCrr) * featuredMatch.settings.totalOvers) ||
                          featuredInn.totalRuns
                        } runs`
                      )}
                    </span>
                  </div>

                  {/* Team 2 / Opponent Innings */}
                  <div className="text-left md:text-right">
                    <p className="font-display font-semibold text-white">
                      {featuredBowlingTeam.name}
                    </p>
                    <p className="font-mono text-xs text-text-muted mt-0.5">
                      {featuredMatch.innings1
                        ? `${featuredMatch.innings1.totalRuns}/${featuredMatch.innings1.totalWickets} (${featuredMatch.innings1.oversFormatted} ov)`
                        : 'Yet to bat'}
                    </p>
                  </div>
                </div>

                {/* Crease Information & Bowler */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-border-custom text-xs">
                  {/* Batters */}
                  <div className="space-y-2 bg-surface-subtle p-4 rounded-xl border border-border-custom/50">
                    <span className="font-mono uppercase text-[10px] text-text-muted tracking-wider block">
                      At The Crease
                    </span>
                    <div className="flex items-center justify-between text-white font-medium">
                      <span>
                        {featuredStriker ? `${featuredStriker.name} *` : 'Striker: Not Set'}
                      </span>
                      <span className="font-mono font-semibold">
                        {featuredStrikerStats ? featuredStrikerStats.runs : 0}{' '}
                        <span className="text-text-muted font-normal">
                          ({featuredStrikerStats ? featuredStrikerStats.ballsFaced : 0}b,{' '}
                          {featuredStrikerStats ? featuredStrikerStats.fours : 0}x4,{' '}
                          {featuredStrikerStats ? featuredStrikerStats.sixes : 0}x6)
                        </span>
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-text-muted">
                      <span>
                        {featuredNonStriker ? featuredNonStriker.name : 'Non-Striker: Not Set'}
                      </span>
                      <span className="font-mono">
                        {featuredNonStrikerStats ? featuredNonStrikerStats.runs : 0}{' '}
                        <span className="font-normal">
                          ({featuredNonStrikerStats ? featuredNonStrikerStats.ballsFaced : 0}b,{' '}
                          {featuredNonStrikerStats ? featuredNonStrikerStats.fours : 0}x4,{' '}
                          {featuredNonStrikerStats ? featuredNonStrikerStats.sixes : 0}x6)
                        </span>
                      </span>
                    </div>
                  </div>

                  {/* Bowler & Over Summary */}
                  <div className="space-y-2 bg-surface-subtle p-4 rounded-xl border border-border-custom/50">
                    <div className="flex items-center justify-between">
                      <span className="font-mono uppercase text-[10px] text-text-muted tracking-wider">
                        Bowling
                      </span>
                      <span className="font-mono text-[11px] text-text-muted">
                        Econ: {featuredBowlerStats ? featuredBowlerStats.economy : '0.00'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-white font-medium">
                      <span>
                        {featuredBowler ? featuredBowler.name : 'Bowler: Select for Over'}
                      </span>
                      <span className="font-mono text-primary font-semibold">
                        {featuredBowlerStats
                          ? `${featuredBowlerStats.overs} - ${featuredBowlerStats.maidens} - ${featuredBowlerStats.runsConceded} - ${featuredBowlerStats.wickets}`
                          : '0.0 - 0 - 0 - 0'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 pt-1 overflow-x-auto">
                      <span className="text-[10px] font-mono text-text-muted mr-1 shrink-0">
                        Over {Math.floor(featuredInn.legalDeliveries / 6) + 1}:
                      </span>
                      {featuredInn.currentOverDeliveries &&
                      featuredInn.currentOverDeliveries.length > 0 ? (
                        featuredInn.currentOverDeliveries.map((b, i) => {
                          const isWkt = b.isWicket;
                          const isBoundary = b.batterRuns === 4 || b.batterRuns === 6;
                          return (
                            <span
                              key={b.id || i}
                              className={`w-5 h-5 rounded-full border text-mono text-[10px] flex items-center justify-center shrink-0 ${
                                isWkt
                                  ? 'bg-primary text-white border-primary font-bold shadow-[0_0_8px_rgba(225,29,72,0.4)]'
                                  : isBoundary
                                  ? 'bg-surface-elevated text-white border-border-light font-bold'
                                  : 'bg-surface-subtle border-border-custom text-text-muted'
                              }`}
                            >
                              {isWkt ? 'W' : b.batterRuns}
                            </span>
                          );
                        })
                      ) : (
                        <span className="text-[10px] text-text-subtle italic">
                          No balls bowled yet in over
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Action Footer */}
                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    onClick={() => onNavigate('spectator', featuredMatch.id)}
                    className="px-4 py-2 rounded-lg bg-surface-elevated hover:bg-border-custom text-white text-xs font-medium transition-colors"
                  >
                    Broadcast Overlay
                  </button>
                  <button
                    onClick={() => handleOpenMatch(featuredMatch)}
                    className="px-5 py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-semibold shadow-[0_0_16px_rgba(225,29,72,0.3)] transition-all"
                  >
                    Score Match
                  </button>
                </div>
              </div>
            ) : (
              // Empty State when no matches exist
              <div className="bg-surface-card rounded-2xl border border-border-custom p-8 text-center space-y-4 shadow-xl">
                <div className="w-12 h-12 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-primary mx-auto">
                  <AlertCircle className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-white text-base">
                    No Live Matches In Progress
                  </h3>
                  <p className="text-xs text-text-muted mt-1 max-w-sm mx-auto">
                    Start a new cricket fixture to stream live telemetry, ball-by-ball commentary,
                    and tournament statistics.
                  </p>
                </div>
                <button
                  onClick={() => onNavigate('new-match')}
                  className="px-5 py-2.5 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-md shadow-primary/25 transition-all inline-flex items-center gap-2"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Create First Match</span>
                </button>
              </div>
            )}
          </div>

          {/* Recent Completed Matches (Clean Minimalist Table) */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display font-semibold text-lg text-white">
                  Match Records & Scorecards
                </h2>
                <p className="text-xs text-text-muted">
                  Official verified scores and tournament results
                </p>
              </div>

              {/* Filter tabs */}
              <div className="flex items-center gap-1.5 bg-surface-card p-1 rounded-xl border border-border-custom self-start sm:self-auto">
                <button
                  onClick={() => setFilter('all')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                    filter === 'all'
                      ? 'bg-primary text-white shadow-sm'
                      : 'text-text-muted hover:text-white'
                  }`}
                >
                  All ({allMatches.length})
                </button>
                <button
                  onClick={() => setFilter('live')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                    filter === 'live'
                      ? 'bg-primary text-white shadow-sm'
                      : 'text-text-muted hover:text-white'
                  }`}
                >
                  Live ({liveMatches.length})
                </button>
                <button
                  onClick={() => setFilter('completed')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                    filter === 'completed'
                      ? 'bg-primary text-white shadow-sm'
                      : 'text-text-muted hover:text-white'
                  }`}
                >
                  Completed ({completedMatches.length})
                </button>
              </div>
            </div>

            <div className="bg-surface-card rounded-2xl border border-border-custom overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-border-custom bg-surface-subtle font-mono text-[11px] uppercase tracking-wider text-text-muted">
                      <th className="py-3 px-5">Date &amp; Event</th>
                      <th className="py-3 px-5">Matchup</th>
                      <th className="py-3 px-5">Result</th>
                      <th className="py-3 px-5 text-right">Scorecard</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-custom/50 text-xs">
                    {filteredMatches.length > 0 ? (
                      filteredMatches.map((m) => {
                        const inn1 = m.innings1;
                        const inn2 = m.innings2;
                        return (
                          <tr
                            key={m.id}
                            className="hover:bg-surface-elevated/40 transition-colors"
                          >
                            <td className="py-4 px-5 whitespace-nowrap">
                              <span className="text-white font-mono block">
                                {m.date || 'Today'}
                              </span>
                              <span className="text-text-muted text-[11px]">
                                {m.format} • {m.tournamentName || m.name}
                              </span>
                            </td>
                            <td className="py-4 px-5">
                              <div className="text-white font-medium">
                                {m.teamA.name} vs {m.teamB.name}
                              </div>
                              <div className="text-text-muted text-[11px] font-mono mt-0.5">
                                {m.teamA.shortName} {inn1.totalRuns}/{inn1.totalWickets} (
                                {inn1.oversFormatted}) vs {m.teamB.shortName}{' '}
                                {inn2
                                  ? `${inn2.totalRuns}/${inn2.totalWickets} (${inn2.oversFormatted})`
                                  : 'Yet to bat'}
                              </div>
                            </td>
                            <td className="py-4 px-5 whitespace-nowrap">
                              <span
                                className={`inline-flex px-2.5 py-1 rounded text-[11px] font-medium border ${
                                  m.status === 'live'
                                    ? 'bg-primary/10 text-primary border-primary/30 font-bold'
                                    : 'bg-surface-elevated text-white border-border-custom'
                                }`}
                              >
                                {m.result?.summary ||
                                  (m.status === 'live' ? 'Match in progress' : 'Fixture completed')}
                              </span>
                            </td>
                            <td className="py-4 px-5 text-right whitespace-nowrap">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  onClick={() => handleOpenMatch(m)}
                                  className="px-3 py-1.5 rounded-lg bg-surface-elevated hover:bg-border-custom text-white text-xs transition-colors"
                                >
                                  {m.status === 'live' ? 'Score' : 'View'}
                                </button>
                                {isAdmin && (
                                  <>
                                    <button
                                      onClick={() => setEditingMatch(m)}
                                      title="Admin: Edit"
                                      className="p-1.5 rounded-lg bg-surface-elevated hover:bg-border-custom text-text-muted hover:text-white transition-colors"
                                    >
                                      <Pencil className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      onClick={async () => {
                                        if (confirm(`Permanently delete "${m.name}"?`)) {
                                          await deleteMatch(m.id);
                                        }
                                      }}
                                      title="Admin: Delete"
                                      className="p-1.5 rounded-lg bg-surface-elevated hover:bg-primary/20 text-text-muted hover:text-primary transition-colors"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={4} className="py-12 text-center text-text-muted text-xs">
                          No matches currently recorded in this category.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* ================= Right Column (4 cols): Tournament Leaders & Stats ================= */}
        <div className="lg:col-span-4 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-lg text-white">Tournament Leaders</h2>
            <span className="font-mono text-xs text-primary uppercase">Live Stats</span>
          </div>

          {/* Top Batsman Card (Dynamically computed from actual match stats) */}
          <div className="bg-surface-card rounded-2xl border border-border-custom p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs uppercase tracking-wider text-text-muted">
                Top Run-Scorer
              </span>
              <span className="font-mono text-xs font-semibold text-primary">#1</span>
            </div>
            {topBatsman ? (
              <>
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-xl bg-surface-elevated border border-border-custom flex items-center justify-center font-display font-bold text-white text-xl">
                    {topBatsman.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <h4 className="font-display font-bold text-white text-base">
                      {topBatsman.name}
                    </h4>
                    <p className="text-xs text-text-muted truncate max-w-[160px]">
                      {topBatsman.team}
                    </p>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="font-display text-2xl font-bold text-white">
                        {topBatsman.runs}
                      </span>
                      <span className="text-xs font-mono text-primary font-bold">Runs</span>
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-3 border-t border-border-custom text-xs">
                  <div>
                    <span className="text-text-muted block text-[11px]">Strike Rate</span>
                    <span className="font-mono font-semibold text-white">
                      {topBatsman.strikeRate}
                    </span>
                  </div>
                  <div>
                    <span className="text-text-muted block text-[11px]">High Score</span>
                    <span className="font-mono font-semibold text-white">
                      {topBatsman.highScore}
                    </span>
                  </div>
                </div>
              </>
            ) : (
              <div className="py-6 text-center text-text-muted text-xs">
                No batting statistics recorded yet. Play a match to view top scorers.
              </div>
            )}
          </div>

          {/* Top Bowler Card (Dynamically computed from actual match stats) */}
          <div className="bg-surface-card rounded-2xl border border-border-custom p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs uppercase tracking-wider text-text-muted">
                Top Wicket-Taker
              </span>
              <span className="font-mono text-xs font-semibold text-primary">#1</span>
            </div>
            {topBowler ? (
              <>
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-xl bg-surface-elevated border border-border-custom flex items-center justify-center font-display font-bold text-primary text-xl">
                    {topBowler.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <h4 className="font-display font-bold text-white text-base">
                      {topBowler.name}
                    </h4>
                    <p className="text-xs text-text-muted truncate max-w-[160px]">
                      {topBowler.team}
                    </p>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="font-display text-2xl font-bold text-white">
                        {topBowler.wickets}
                      </span>
                      <span className="text-xs font-mono text-primary font-bold">Wickets</span>
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-3 border-t border-border-custom text-xs">
                  <div>
                    <span className="text-text-muted block text-[11px]">Economy</span>
                    <span className="font-mono font-semibold text-white">
                      {topBowler.economy}
                    </span>
                  </div>
                  <div>
                    <span className="text-text-muted block text-[11px]">Best Spell</span>
                    <span className="font-mono font-semibold text-white">
                      {topBowler.bestSpell}
                    </span>
                  </div>
                </div>
              </>
            ) : (
              <div className="py-6 text-center text-text-muted text-xs">
                No bowling figures recorded yet. Play a match to view top bowlers.
              </div>
            )}
          </div>

          {/* Minimalist Quick Actions */}
          <div className="bg-surface-card rounded-2xl border border-border-custom p-5 space-y-3 shadow-xl">
            <span className="font-mono text-xs uppercase tracking-wider text-text-muted block">
              Quick Controls
            </span>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                onClick={() => {
                  if (featuredMatch) handleOpenMatch(featuredMatch);
                  else onNavigate('new-match');
                }}
                className="p-2.5 rounded-lg bg-surface-subtle hover:bg-surface-elevated border border-border-custom text-left text-white transition-colors flex items-center gap-2"
              >
                <RefreshCw className="w-4 h-4 text-primary shrink-0" />
                <span>Change Innings</span>
              </button>
              <button
                onClick={() => {
                  if (featuredMatch) handleOpenMatch(featuredMatch);
                  else alert('Select or start a match first.');
                }}
                className="p-2.5 rounded-lg bg-surface-subtle hover:bg-surface-elevated border border-border-custom text-left text-white transition-colors flex items-center gap-2"
              >
                <CheckCircle className="w-4 h-4 text-primary shrink-0" />
                <span>Signoff Match</span>
              </button>
              <button
                onClick={handleExportData}
                className="p-2.5 rounded-lg bg-surface-subtle hover:bg-surface-elevated border border-border-custom text-left text-white transition-colors flex items-center gap-2"
              >
                <FileDown className="w-4 h-4 text-primary shrink-0" />
                <span>Export Data</span>
              </button>
              <button
                onClick={() =>
                  onNavigate('spectator', featuredMatch ? featuredMatch.id : undefined)
                }
                className="p-2.5 rounded-lg bg-surface-subtle hover:bg-surface-elevated border border-border-custom text-left text-white transition-colors flex items-center gap-2"
              >
                <Tv className="w-4 h-4 text-primary shrink-0" />
                <span>OBS Feed</span>
              </button>
            </div>
          </div>
        </div>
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
