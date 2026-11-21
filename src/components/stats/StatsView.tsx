import React, { useState } from 'react';
import { Match } from '../../types/cricket';
import { StatisticsCalculator, AggregatedPlayerStats } from '../../engine/statisticsCalculator';
import { JokerBadge } from '../common/JokerBadge';
import {
  Trophy,
  Flame,
  Award,
  Zap,
  Target,
  BarChart2,
  TrendingUp,
  Layers,
  Filter
} from 'lucide-react';

interface StatsViewProps {
  match: Match;
}

export const StatsView: React.FC<StatsViewProps> = ({ match }) => {
  const [filter, setFilter] = useState<'match' | 'inn1' | 'inn2' | 'teamA' | 'teamB'>('match');
  const [jokerTabs, setJokerTabs] = useState<Record<string, 'teamA' | 'teamB' | 'combined'>>({});

  const aggregatedStatsMap = StatisticsCalculator.calculateAggregatedStats(match);
  const leaderboards = StatisticsCalculator.calculateLeaderboards(match);
  const jokerPerformances = StatisticsCalculator.calculateJokerStats(match);

  let playersList = Object.values(aggregatedStatsMap);

  if (filter === 'teamA') {
    playersList = playersList.filter((p) => p.teamId === match.teamA.id);
  } else if (filter === 'teamB') {
    playersList = playersList.filter((p) => p.teamId === match.teamB.id);
  }

  // Active batters & bowlers sorted by runs and wickets
  const topBatters = [...playersList]
    .filter((p) => p.runs > 0 || p.ballsFaced > 0)
    .sort((a, b) => b.runs - a.runs);

  const topBowlers = [...playersList]
    .filter((p) => p.legalBallsBowled > 0)
    .sort((a, b) => b.wickets - a.wickets || a.runsConceded - b.runsConceded);

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header & Filter Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-[#121622] border border-[#232B3B]">
        <div className="flex items-center gap-2">
          <BarChart2 className="w-5 h-5 text-primary" />
          <div>
            <h2 className="text-sm font-extrabold text-white">Live Match Statistics</h2>
            <p className="text-[11px] text-gray-400">
              Auto-calculated in real time from ball-by-ball single source of truth
            </p>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {[
            { id: 'match', label: 'Entire Match' },
            { id: 'teamA', label: match.teamA.shortName },
            { id: 'teamB', label: match.teamB.shortName }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id as any)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
                filter === tab.id
                  ? 'bg-primary text-white shadow-sm'
                  : 'bg-[#181E2E] border border-[#232B3B] text-gray-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* DEDICATED JOKER PERFORMANCE SECTION */}
      {jokerPerformances.length > 0 && (
        <div className="p-5 md:p-6 rounded-3xl bg-[#121622] border border-purple-500/40 space-y-5 shadow-2xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#232B3B] pb-3">
            <div className="flex items-center gap-2.5">
              <span className="text-2xl select-none">🃏</span>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-extrabold text-white">
                    Joker Player Performance Analysis
                  </h3>
                  <JokerBadge size="xs" />
                </div>
                <p className="text-[11px] text-gray-400">
                  Dual-team representation records: separate Team A, Team B, and combined aggregate summary
                </p>
              </div>
            </div>

            <span className="text-[11px] font-mono font-bold text-purple-300 px-2.5 py-1 rounded-full bg-purple-950/80 border border-purple-500/40 self-start sm:self-auto">
              {jokerPerformances.length} Active Joker{jokerPerformances.length > 1 ? 's' : ''}
            </span>
          </div>

          <div className="space-y-4">
            {jokerPerformances.map((jp) => {
              const currentTab = jokerTabs[jp.playerId] || 'combined';
              const teamA = jp.teamAStats;
              const teamB = jp.teamBStats;
              const comb = jp.combined;

              return (
                <div
                  key={jp.playerId}
                  className="p-4 rounded-2xl bg-[#0A0D14]/90 border border-purple-500/30 space-y-4"
                >
                  {/* Joker Header + View Tabs (Team A / Team B / Combined) */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#232B3B]/80 pb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-purple-950 border border-purple-500/40 flex items-center justify-center text-xs font-black text-purple-300">
                        {jp.playerName.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-extrabold text-white">{jp.playerName}</h4>
                          <JokerBadge size="xs" />
                        </div>
                        <p className="text-[10px] text-gray-400 font-sans">
                          Represented <span className="text-primary font-semibold">{match.teamA.name}</span> &{' '}
                          <span className="text-blue-400 font-semibold">{match.teamB.name}</span>
                        </p>
                      </div>
                    </div>

                    {/* Team A / Team B / Combined View Selector */}
                    <div className="flex items-center gap-1 bg-[#181E2E] p-1 rounded-xl border border-[#232B3B] self-start sm:self-auto">
                      <button
                        type="button"
                        onClick={() =>
                          setJokerTabs((prev) => ({ ...prev, [jp.playerId]: 'teamA' }))
                        }
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                          currentTab === 'teamA'
                            ? 'bg-primary text-black shadow-sm font-extrabold'
                            : 'text-gray-400 hover:text-white'
                        }`}
                      >
                        {match.teamA.shortName}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setJokerTabs((prev) => ({ ...prev, [jp.playerId]: 'teamB' }))
                        }
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                          currentTab === 'teamB'
                            ? 'bg-blue-600 text-white shadow-sm font-extrabold'
                            : 'text-gray-400 hover:text-white'
                        }`}
                      >
                        {match.teamB.shortName}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setJokerTabs((prev) => ({ ...prev, [jp.playerId]: 'combined' }))
                        }
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
                          currentTab === 'combined'
                            ? 'bg-purple-600 text-white shadow-sm font-extrabold'
                            : 'text-gray-400 hover:text-white'
                        }`}
                      >
                        <span>Combined</span>
                      </button>
                    </div>
                  </div>

                  {/* DISPLAY SELECTED VIEW */}
                  {currentTab === 'teamA' && (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-primary" />
                        <span className="text-xs font-bold text-primary-light">
                          Performance for {match.teamA.name}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {/* Batting Card */}
                        <div className="p-3.5 rounded-xl bg-[#181E2E] border border-[#232B3B] space-y-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                            Batting Record ({teamA.dismissalText || 'Not Out'})
                          </span>
                          <div className="grid grid-cols-5 gap-1 text-center font-mono">
                            <div className="p-1.5 rounded-lg bg-[#121622]">
                              <p className="text-[9px] text-gray-400 font-sans">Runs</p>
                              <p className="text-sm font-extrabold text-white">{teamA.runs}</p>
                            </div>
                            <div className="p-1.5 rounded-lg bg-[#121622]">
                              <p className="text-[9px] text-gray-400 font-sans">Balls</p>
                              <p className="text-sm font-bold text-gray-300">{teamA.ballsFaced}</p>
                            </div>
                            <div className="p-1.5 rounded-lg bg-[#121622]">
                              <p className="text-[9px] text-gray-400 font-sans">4s</p>
                              <p className="text-sm font-bold text-gray-300">{teamA.fours}</p>
                            </div>
                            <div className="p-1.5 rounded-lg bg-[#121622]">
                              <p className="text-[9px] text-gray-400 font-sans">6s</p>
                              <p className="text-sm font-bold text-gray-300">{teamA.sixes}</p>
                            </div>
                            <div className="p-1.5 rounded-lg bg-[#121622]">
                              <p className="text-[9px] text-gray-400 font-sans">SR</p>
                              <p className="text-sm font-bold text-primary">
                                {teamA.strikeRate.toFixed(1)}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Bowling Card */}
                        <div className="p-3.5 rounded-xl bg-[#181E2E] border border-[#232B3B] space-y-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                            Bowling Figures
                          </span>
                          <div className="grid grid-cols-5 gap-1 text-center font-mono">
                            <div className="p-1.5 rounded-lg bg-[#121622]">
                              <p className="text-[9px] text-gray-400 font-sans">Overs</p>
                              <p className="text-sm font-bold text-gray-300">{teamA.overs}</p>
                            </div>
                            <div className="p-1.5 rounded-lg bg-[#121622]">
                              <p className="text-[9px] text-gray-400 font-sans">Maidens</p>
                              <p className="text-sm font-bold text-gray-300">{teamA.maidens}</p>
                            </div>
                            <div className="p-1.5 rounded-lg bg-[#121622]">
                              <p className="text-[9px] text-gray-400 font-sans">Runs</p>
                              <p className="text-sm font-bold text-white">{teamA.runsConceded}</p>
                            </div>
                            <div className="p-1.5 rounded-lg bg-[#121622]">
                              <p className="text-[9px] text-gray-400 font-sans">Wkts</p>
                              <p className="text-sm font-extrabold text-amber-400">
                                {teamA.wickets}
                              </p>
                            </div>
                            <div className="p-1.5 rounded-lg bg-[#121622]">
                              <p className="text-[9px] text-gray-400 font-sans">Econ</p>
                              <p className="text-sm font-bold text-primary">
                                {teamA.economy.toFixed(2)}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {currentTab === 'teamB' && (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                        <span className="text-xs font-bold text-blue-300">
                          Performance for {match.teamB.name}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {/* Batting Card */}
                        <div className="p-3.5 rounded-xl bg-[#181E2E] border border-[#232B3B] space-y-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                            Batting Record ({teamB.dismissalText || 'Not Out'})
                          </span>
                          <div className="grid grid-cols-5 gap-1 text-center font-mono">
                            <div className="p-1.5 rounded-lg bg-[#121622]">
                              <p className="text-[9px] text-gray-400 font-sans">Runs</p>
                              <p className="text-sm font-extrabold text-white">{teamB.runs}</p>
                            </div>
                            <div className="p-1.5 rounded-lg bg-[#121622]">
                              <p className="text-[9px] text-gray-400 font-sans">Balls</p>
                              <p className="text-sm font-bold text-gray-300">{teamB.ballsFaced}</p>
                            </div>
                            <div className="p-1.5 rounded-lg bg-[#121622]">
                              <p className="text-[9px] text-gray-400 font-sans">4s</p>
                              <p className="text-sm font-bold text-gray-300">{teamB.fours}</p>
                            </div>
                            <div className="p-1.5 rounded-lg bg-[#121622]">
                              <p className="text-[9px] text-gray-400 font-sans">6s</p>
                              <p className="text-sm font-bold text-gray-300">{teamB.sixes}</p>
                            </div>
                            <div className="p-1.5 rounded-lg bg-[#121622]">
                              <p className="text-[9px] text-gray-400 font-sans">SR</p>
                              <p className="text-sm font-bold text-primary">
                                {teamB.strikeRate.toFixed(1)}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Bowling Card */}
                        <div className="p-3.5 rounded-xl bg-[#181E2E] border border-[#232B3B] space-y-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                            Bowling Figures
                          </span>
                          <div className="grid grid-cols-5 gap-1 text-center font-mono">
                            <div className="p-1.5 rounded-lg bg-[#121622]">
                              <p className="text-[9px] text-gray-400 font-sans">Overs</p>
                              <p className="text-sm font-bold text-gray-300">{teamB.overs}</p>
                            </div>
                            <div className="p-1.5 rounded-lg bg-[#121622]">
                              <p className="text-[9px] text-gray-400 font-sans">Maidens</p>
                              <p className="text-sm font-bold text-gray-300">{teamB.maidens}</p>
                            </div>
                            <div className="p-1.5 rounded-lg bg-[#121622]">
                              <p className="text-[9px] text-gray-400 font-sans">Runs</p>
                              <p className="text-sm font-bold text-white">{teamB.runsConceded}</p>
                            </div>
                            <div className="p-1.5 rounded-lg bg-[#121622]">
                              <p className="text-[9px] text-gray-400 font-sans">Wkts</p>
                              <p className="text-sm font-extrabold text-amber-400">
                                {teamB.wickets}
                              </p>
                            </div>
                            <div className="p-1.5 rounded-lg bg-[#121622]">
                              <p className="text-[9px] text-gray-400 font-sans">Econ</p>
                              <p className="text-sm font-bold text-primary">
                                {teamB.economy.toFixed(2)}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {currentTab === 'combined' && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-purple-400" />
                          <span className="text-xs font-bold text-purple-300">
                            Combined Match Aggregate
                          </span>
                        </div>
                        <span className="text-[10px] text-gray-500 italic">
                          (Summary across both innings)
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {/* Combined Batting */}
                        <div className="p-3.5 rounded-xl bg-purple-950/20 border border-purple-500/30 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-purple-300">
                              Combined Batting
                            </span>
                            <span className="text-[10px] text-gray-400 font-mono">
                              {teamA.runs} ({match.teamA.shortName}) + {teamB.runs} ({match.teamB.shortName})
                            </span>
                          </div>
                          <div className="grid grid-cols-5 gap-1 text-center font-mono">
                            <div className="p-1.5 rounded-lg bg-[#121622]">
                              <p className="text-[9px] text-gray-400 font-sans">Runs</p>
                              <p className="text-base font-black text-white">{comb.runs}</p>
                            </div>
                            <div className="p-1.5 rounded-lg bg-[#121622]">
                              <p className="text-[9px] text-gray-400 font-sans">Balls</p>
                              <p className="text-sm font-bold text-gray-300">{comb.ballsFaced}</p>
                            </div>
                            <div className="p-1.5 rounded-lg bg-[#121622]">
                              <p className="text-[9px] text-gray-400 font-sans">4s</p>
                              <p className="text-sm font-bold text-gray-300">{comb.fours}</p>
                            </div>
                            <div className="p-1.5 rounded-lg bg-[#121622]">
                              <p className="text-[9px] text-gray-400 font-sans">6s</p>
                              <p className="text-sm font-bold text-gray-300">{comb.sixes}</p>
                            </div>
                            <div className="p-1.5 rounded-lg bg-[#121622]">
                              <p className="text-[9px] text-gray-400 font-sans">SR</p>
                              <p className="text-sm font-bold text-primary">
                                {comb.strikeRate.toFixed(1)}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Combined Bowling */}
                        <div className="p-3.5 rounded-xl bg-purple-950/20 border border-purple-500/30 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-purple-300">
                              Combined Bowling
                            </span>
                            <span className="text-[10px] text-gray-400 font-mono">
                              {comb.bestBowlingFigures !== '0/0' ? `Best: ${comb.bestBowlingFigures}` : '0/0'}
                            </span>
                          </div>
                          <div className="grid grid-cols-5 gap-1 text-center font-mono">
                            <div className="p-1.5 rounded-lg bg-[#121622]">
                              <p className="text-[9px] text-gray-400 font-sans">Overs</p>
                              <p className="text-sm font-bold text-gray-300">{comb.overs}</p>
                            </div>
                            <div className="p-1.5 rounded-lg bg-[#121622]">
                              <p className="text-[9px] text-gray-400 font-sans">Maidens</p>
                              <p className="text-sm font-bold text-gray-300">{comb.maidens}</p>
                            </div>
                            <div className="p-1.5 rounded-lg bg-[#121622]">
                              <p className="text-[9px] text-gray-400 font-sans">Runs</p>
                              <p className="text-sm font-bold text-white">{comb.runsConceded}</p>
                            </div>
                            <div className="p-1.5 rounded-lg bg-[#121622]">
                              <p className="text-[9px] text-gray-400 font-sans">Wkts</p>
                              <p className="text-base font-black text-amber-400">{comb.wickets}</p>
                            </div>
                            <div className="p-1.5 rounded-lg bg-[#121622]">
                              <p className="text-[9px] text-gray-400 font-sans">Econ</p>
                              <p className="text-sm font-bold text-primary">
                                {comb.economy.toFixed(2)}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="p-2.5 rounded-xl bg-[#181E2E] border border-[#232B3B] text-[11px] text-gray-400">
                        <strong className="text-purple-300">Note:</strong> Combined figures are an aggregate summary across both innings. Official scorecard, worm chart, and team standings strictly maintain individual team separation.
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* D. MATCH LEADERBOARDS STRIP */}
      <div className="space-y-3">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-400 flex items-center gap-2">
          <Trophy className="w-4 h-4 text-amber-400" />
          <span>Match Leaderboards</span>
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {/* Most Runs */}
          <div className="p-3.5 rounded-2xl bg-[#121622] border border-[#232B3B] space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
              Most Runs
            </span>
            {leaderboards.mostRuns[0] ? (
              <div>
                <p className="text-sm font-extrabold text-white truncate">
                  {leaderboards.mostRuns[0].playerName}
                </p>
                <div className="flex items-baseline gap-1 mt-0.5">
                  <span className="text-2xl font-black font-mono text-primary">
                    {leaderboards.mostRuns[0].runs}
                  </span>
                  <span className="text-xs text-gray-400 font-mono">
                    ({leaderboards.mostRuns[0].balls}b)
                  </span>
                </div>
                <p className="text-[10px] text-gray-500 font-mono">
                  SR: {leaderboards.mostRuns[0].strikeRate}
                </p>
              </div>
            ) : (
              <p className="text-xs text-gray-500 italic">No runs yet</p>
            )}
          </div>

          {/* Most Wickets */}
          <div className="p-3.5 rounded-2xl bg-[#121622] border border-[#232B3B] space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
              Most Wickets
            </span>
            {leaderboards.mostWickets[0] ? (
              <div>
                <p className="text-sm font-extrabold text-white truncate">
                  {leaderboards.mostWickets[0].playerName}
                </p>
                <div className="flex items-baseline gap-1 mt-0.5">
                  <span className="text-2xl font-black font-mono text-amber-400">
                    {leaderboards.mostWickets[0].wickets}
                  </span>
                  <span className="text-xs text-gray-400 font-mono">
                    /{leaderboards.mostWickets[0].runs}
                  </span>
                </div>
                <p className="text-[10px] text-gray-500 font-mono">
                  {leaderboards.mostWickets[0].overs} ov
                </p>
              </div>
            ) : (
              <p className="text-xs text-gray-500 italic">No wickets yet</p>
            )}
          </div>

          {/* Best Strike Rate */}
          <div className="p-3.5 rounded-2xl bg-[#121622] border border-[#232B3B] space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
              Best Strike Rate
            </span>
            {leaderboards.bestStrikeRate[0] ? (
              <div>
                <p className="text-sm font-extrabold text-white truncate">
                  {leaderboards.bestStrikeRate[0].playerName}
                </p>
                <p className="text-2xl font-black font-mono text-primary mt-0.5">
                  {leaderboards.bestStrikeRate[0].strikeRate}
                </p>
                <p className="text-[10px] text-gray-500 font-mono">
                  {leaderboards.bestStrikeRate[0].runs} off {leaderboards.bestStrikeRate[0].balls}b
                </p>
              </div>
            ) : (
              <p className="text-xs text-gray-500 italic">Min 5 balls</p>
            )}
          </div>

          {/* Best Economy */}
          <div className="p-3.5 rounded-2xl bg-[#121622] border border-[#232B3B] space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
              Best Economy
            </span>
            {leaderboards.bestEconomy[0] ? (
              <div>
                <p className="text-sm font-extrabold text-white truncate">
                  {leaderboards.bestEconomy[0].playerName}
                </p>
                <p className="text-2xl font-black font-mono text-amber-400 mt-0.5">
                  {leaderboards.bestEconomy[0].economy.toFixed(2)}
                </p>
                <p className="text-[10px] text-gray-500 font-mono">
                  {leaderboards.bestEconomy[0].runs} runs in {leaderboards.bestEconomy[0].overs} ov
                </p>
              </div>
            ) : (
              <p className="text-xs text-gray-500 italic">Min 1 over</p>
            )}
          </div>
        </div>
      </div>

      {/* C. PLAYER STATISTICS CARDS (Batting & Bowling Spotlights) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Batsman Card Spotlight */}
        <div className="p-5 rounded-3xl bg-gradient-to-b from-[#181E2E] to-[#121622] border border-primary/30 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-primary uppercase tracking-wider flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5" />
              Top Batter Card
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#0A0D14] text-gray-400">
              Form Guide
            </span>
          </div>

          {topBatters[0] ? (
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary to-emerald-800 flex items-center justify-center text-base font-extrabold text-white shadow-lg">
                  {topBatters[0].playerName.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <h4 className="text-base font-extrabold text-white">
                    {topBatters[0].playerName}
                  </h4>
                  <p className="text-xs text-gray-400">{topBatters[0].teamName}</p>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2 pt-2 border-t border-[#232B3B]">
                <div className="p-2 rounded-xl bg-[#0A0D14] text-center">
                  <p className="text-[10px] text-gray-500 uppercase">Runs</p>
                  <p className="text-base font-black font-mono text-white">
                    {topBatters[0].runs}
                  </p>
                </div>
                <div className="p-2 rounded-xl bg-[#0A0D14] text-center">
                  <p className="text-[10px] text-gray-500 uppercase">Balls</p>
                  <p className="text-base font-black font-mono text-gray-300">
                    {topBatters[0].ballsFaced}
                  </p>
                </div>
                <div className="p-2 rounded-xl bg-[#0A0D14] text-center">
                  <p className="text-[10px] text-gray-500 uppercase">4s / 6s</p>
                  <p className="text-base font-black font-mono text-amber-400">
                    {topBatters[0].fours}/{topBatters[0].sixes}
                  </p>
                </div>
                <div className="p-2 rounded-xl bg-[#0A0D14] text-center">
                  <p className="text-[10px] text-gray-500 uppercase">SR</p>
                  <p className="text-base font-black font-mono text-primary">
                    {topBatters[0].strikeRate}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-gray-500 py-6 text-center italic">
              No batting data recorded yet.
            </p>
          )}
        </div>

        {/* Bowler Card Spotlight */}
        <div className="p-5 rounded-3xl bg-gradient-to-b from-[#181E2E] to-[#121622] border border-amber-500/30 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5" />
              Top Bowler Card
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#0A0D14] text-gray-400">
              Figures
            </span>
          </div>

          {topBowlers[0] ? (
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-600 to-amber-800 flex items-center justify-center text-base font-extrabold text-white shadow-lg">
                  {topBowlers[0].playerName.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <h4 className="text-base font-extrabold text-white">
                    {topBowlers[0].playerName}
                  </h4>
                  <p className="text-xs text-gray-400">{topBowlers[0].teamName}</p>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2 pt-2 border-t border-[#232B3B]">
                <div className="p-2 rounded-xl bg-[#0A0D14] text-center">
                  <p className="text-[10px] text-gray-500 uppercase">Overs</p>
                  <p className="text-base font-black font-mono text-white">
                    {topBowlers[0].overs}
                  </p>
                </div>
                <div className="p-2 rounded-xl bg-[#0A0D14] text-center">
                  <p className="text-[10px] text-gray-500 uppercase">Runs</p>
                  <p className="text-base font-black font-mono text-gray-300">
                    {topBowlers[0].runsConceded}
                  </p>
                </div>
                <div className="p-2 rounded-xl bg-[#0A0D14] text-center">
                  <p className="text-[10px] text-gray-500 uppercase">Wickets</p>
                  <p className="text-base font-black font-mono text-amber-400">
                    {topBowlers[0].wickets}
                  </p>
                </div>
                <div className="p-2 rounded-xl bg-[#0A0D14] text-center">
                  <p className="text-[10px] text-gray-500 uppercase">Econ</p>
                  <p className="text-base font-black font-mono text-primary">
                    {topBowlers[0].economy.toFixed(2)}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-gray-500 py-6 text-center italic">
              No bowling data recorded yet.
            </p>
          )}
        </div>
      </div>

      {/* A. BATTING STATISTICS COMPLETE TABLE */}
      <div className="space-y-2">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-primary flex items-center justify-between">
          <span>A. Batting Performance Registry</span>
          <span className="text-[10px] text-gray-400 font-mono">Formula: SR = (R/B) × 100</span>
        </h3>

        <div className="overflow-x-auto rounded-2xl border border-[#232B3B] bg-[#0A0D14]">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#181E2E] text-gray-400 font-bold text-[11px] uppercase tracking-wider border-b border-[#232B3B]">
              <tr>
                <th className="py-2.5 px-3">Player</th>
                <th className="py-2.5 px-3">Team</th>
                <th className="py-2.5 px-3 text-right">Runs</th>
                <th className="py-2.5 px-3 text-right">Balls</th>
                <th className="py-2.5 px-3 text-right">SR</th>
                <th className="py-2.5 px-3 text-right">HS</th>
                <th className="py-2.5 px-3 text-right">4s</th>
                <th className="py-2.5 px-3 text-right">6s</th>
                <th className="py-2.5 px-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#232B3B]/60">
              {topBatters.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-6 text-center text-gray-500 italic">
                    No batting events recorded yet.
                  </td>
                </tr>
              ) : (
                topBatters.map((p) => (
                  <tr key={p.playerId} className="hover:bg-[#181E2E]/50 transition-colors">
                    <td className="py-2.5 px-3 font-bold text-white">{p.playerName}</td>
                    <td className="py-2.5 px-3 text-gray-400 text-[11px]">{p.teamName}</td>
                    <td className="py-2.5 px-3 text-right font-extrabold font-mono text-white">
                      {p.runs}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-gray-400">
                      {p.ballsFaced}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-primary font-bold">
                      {p.strikeRate}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-gray-300">
                      {p.highestScore}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-gray-400">{p.fours}</td>
                    <td className="py-2.5 px-3 text-right font-mono text-gray-400">{p.sixes}</td>
                    <td className="py-2.5 px-3 text-right text-[11px]">
                      {p.isNotOut ? (
                        <span className="text-primary font-bold">Not Out</span>
                      ) : (
                        <span className="text-gray-400">Out</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* B. BOWLING STATISTICS COMPLETE TABLE */}
      <div className="space-y-2 pt-2">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-400 flex items-center justify-between">
          <span>B. Bowling Performance Registry</span>
          <span className="text-[10px] text-gray-400 font-mono">Formula: Econ = (R/Balls) × 6</span>
        </h3>

        <div className="overflow-x-auto rounded-2xl border border-[#232B3B] bg-[#0A0D14]">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#181E2E] text-gray-400 font-bold text-[11px] uppercase tracking-wider border-b border-[#232B3B]">
              <tr>
                <th className="py-2.5 px-3">Bowler</th>
                <th className="py-2.5 px-3">Team</th>
                <th className="py-2.5 px-3 text-right">O</th>
                <th className="py-2.5 px-3 text-right">M</th>
                <th className="py-2.5 px-3 text-right">R</th>
                <th className="py-2.5 px-3 text-right">W</th>
                <th className="py-2.5 px-3 text-right">ECON</th>
                <th className="py-2.5 px-3 text-right">Best</th>
                <th className="py-2.5 px-3 text-right">WD</th>
                <th className="py-2.5 px-3 text-right">NB</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#232B3B]/60">
              {topBowlers.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-6 text-center text-gray-500 italic">
                    No bowling events recorded yet.
                  </td>
                </tr>
              ) : (
                topBowlers.map((b) => (
                  <tr key={b.playerId} className="hover:bg-[#181E2E]/50 transition-colors">
                    <td className="py-2.5 px-3 font-bold text-white">{b.playerName}</td>
                    <td className="py-2.5 px-3 text-gray-400 text-[11px]">{b.teamName}</td>
                    <td className="py-2.5 px-3 text-right font-mono text-gray-300">{b.overs}</td>
                    <td className="py-2.5 px-3 text-right font-mono text-gray-400">{b.maidens}</td>
                    <td className="py-2.5 px-3 text-right font-mono text-gray-300 font-bold">
                      {b.runsConceded}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-amber-400 font-black">
                      {b.wickets}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-primary font-bold">
                      {b.economy.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-gray-300">
                      {b.bestBowlingFigures}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-gray-400">{b.wides}</td>
                    <td className="py-2.5 px-3 text-right font-mono text-gray-400">{b.noBalls}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

