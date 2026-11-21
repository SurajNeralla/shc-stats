import {
  BatterInningsStats,
  BowlerInningsStats,
  InningsState,
  Match,
  JokerCombinedPerformance,
  JokerTeamPerformance
} from '../types/cricket';

export interface AggregatedPlayerStats {
  playerId: string;
  playerName: string;
  teamId: string;
  teamName: string;
  // Batting
  battingInnings: number;
  runs: number;
  ballsFaced: number;
  fours: number;
  sixes: number;
  strikeRate: number;
  isNotOut: boolean;
  highestScore: number;
  // Bowling
  bowlingInnings: number;
  legalBallsBowled: number;
  overs: string;
  maidens: number;
  runsConceded: number;
  wickets: number;
  economy: number;
  wides: number;
  noBalls: number;
  bestBowlingFigures: string; // e.g. "3/14"
}

export interface MatchLeaderboards {
  mostRuns: { playerId: string; playerName: string; teamName: string; runs: number; balls: number; strikeRate: number }[];
  highestScore: { playerId: string; playerName: string; teamName: string; runs: number; isNotOut: boolean }[];
  bestStrikeRate: { playerId: string; playerName: string; teamName: string; strikeRate: number; runs: number; balls: number }[];
  mostFours: { playerId: string; playerName: string; teamName: string; fours: number }[];
  mostSixes: { playerId: string; playerName: string; teamName: string; sixes: number }[];
  mostWickets: { playerId: string; playerName: string; teamName: string; wickets: number; runs: number; overs: string }[];
  bestEconomy: { playerId: string; playerName: string; teamName: string; economy: number; overs: string; runs: number }[];
  bestBowlingFigures: { playerId: string; playerName: string; teamName: string; figures: string; wickets: number; runs: number }[];
}

export class StatisticsCalculator {
  public static calculateAggregatedStats(match: Match): Record<string, AggregatedPlayerStats> {
    const stats: Record<string, AggregatedPlayerStats> = {};

    const getTeam = (teamId: string) => {
      if (match.teamA.id === teamId) return match.teamA;
      return match.teamB;
    };

    const getPlayer = (playerId: string) => {
      const p1 = match.teamA.players.find((p) => p.id === playerId);
      if (p1) return { player: p1, team: match.teamA };
      const p2 = match.teamB.players.find((p) => p.id === playerId);
      if (p2) return { player: p2, team: match.teamB };
      return null;
    };

    const ensureEntry = (playerId: string): AggregatedPlayerStats => {
      if (!stats[playerId]) {
        const found = getPlayer(playerId);
        const name = found ? found.player.name : `Player ${playerId.slice(0, 4)}`;
        const teamId = found ? found.team.id : '';
        const teamName = found ? found.team.name : '';

        stats[playerId] = {
          playerId,
          playerName: name,
          teamId,
          teamName,
          battingInnings: 0,
          runs: 0,
          ballsFaced: 0,
          fours: 0,
          sixes: 0,
          strikeRate: 0,
          isNotOut: true,
          highestScore: 0,
          bowlingInnings: 0,
          legalBallsBowled: 0,
          overs: '0.0',
          maidens: 0,
          runsConceded: 0,
          wickets: 0,
          economy: 0,
          wides: 0,
          noBalls: 0,
          bestBowlingFigures: '0/0'
        };
      }
      return stats[playerId];
    };

    const processInnings = (inn: InningsState) => {
      // Batting
      for (const bId of Object.keys(inn.battingStats)) {
        const b = inn.battingStats[bId];
        const entry = ensureEntry(bId);

        entry.battingInnings += 1;
        entry.runs += b.runs;
        entry.ballsFaced += b.ballsFaced;
        entry.fours += b.fours;
        entry.sixes += b.sixes;
        if (b.runs > entry.highestScore) {
          entry.highestScore = b.runs;
        }
        if (b.isOut) {
          entry.isNotOut = false;
        }
      }

      // Bowling
      for (const bowId of Object.keys(inn.bowlingStats)) {
        const bow = inn.bowlingStats[bowId];
        const entry = ensureEntry(bowId);

        entry.bowlingInnings += 1;
        entry.legalBallsBowled += bow.legalBallsBowled;
        entry.maidens += bow.maidens;
        entry.runsConceded += bow.runsConceded;
        entry.wickets += bow.wickets;
        entry.wides += bow.wides;
        entry.noBalls += bow.noBalls;

        // Best bowling figures logic (more wickets, then fewer runs)
        const currentFiguresWickets = parseInt(entry.bestBowlingFigures.split('/')[0] || '0', 10);
        const currentFiguresRuns = parseInt(entry.bestBowlingFigures.split('/')[1] || '999', 10);

        if (
          bow.wickets > currentFiguresWickets ||
          (bow.wickets === currentFiguresWickets && bow.runsConceded < currentFiguresRuns)
        ) {
          entry.bestBowlingFigures = `${bow.wickets}/${bow.runsConceded}`;
        }
      }
    };

    if (match.innings1) processInnings(match.innings1);
    if (match.innings2) processInnings(match.innings2);

    // Compute derived rates
    for (const pId of Object.keys(stats)) {
      const p = stats[pId];
      p.strikeRate =
        p.ballsFaced > 0 ? Number(((p.runs / p.ballsFaced) * 100).toFixed(2)) : 0;

      const fullOvers = Math.floor(p.legalBallsBowled / 6);
      const remainingBalls = p.legalBallsBowled % 6;
      p.overs = `${fullOvers}.${remainingBalls}`;
      p.economy =
        p.legalBallsBowled > 0
          ? Number(((p.runsConceded / p.legalBallsBowled) * 6).toFixed(2))
          : 0;
    }

    return stats;
  }

  public static calculateTournamentAggregatedStats(matches: Match[]): Record<string, AggregatedPlayerStats> {
    const combinedStats: Record<string, AggregatedPlayerStats> = {};

    for (const match of matches) {
      const matchStats = this.calculateAggregatedStats(match);
      for (const pId of Object.keys(matchStats)) {
        const ms = matchStats[pId];
        if (!combinedStats[pId]) {
          combinedStats[pId] = { ...ms };
        } else {
          const cs = combinedStats[pId];
          cs.battingInnings += ms.battingInnings;
          cs.runs += ms.runs;
          cs.ballsFaced += ms.ballsFaced;
          cs.fours += ms.fours;
          cs.sixes += ms.sixes;
          if (ms.highestScore > cs.highestScore) {
            cs.highestScore = ms.highestScore;
          }
          if (!ms.isNotOut) {
            cs.isNotOut = false;
          }
          cs.bowlingInnings += ms.bowlingInnings;
          cs.legalBallsBowled += ms.legalBallsBowled;
          cs.maidens += ms.maidens;
          cs.runsConceded += ms.runsConceded;
          cs.wickets += ms.wickets;
          cs.wides += ms.wides;
          cs.noBalls += ms.noBalls;

          // Best bowling comparison
          const [csW, csR] = cs.bestBowlingFigures.split('/').map(Number);
          const [msW, msR] = ms.bestBowlingFigures.split('/').map(Number);
          if (msW > (csW || 0) || (msW === csW && msR < csR)) {
            cs.bestBowlingFigures = ms.bestBowlingFigures;
          }
        }
      }
    }

    // Recompute averages & rates
    for (const pId of Object.keys(combinedStats)) {
      const p = combinedStats[pId];
      p.strikeRate = p.ballsFaced > 0 ? Number(((p.runs / p.ballsFaced) * 100).toFixed(2)) : 0;
      const fullOvers = Math.floor(p.legalBallsBowled / 6);
      const remainingBalls = p.legalBallsBowled % 6;
      p.overs = `${fullOvers}.${remainingBalls}`;
      p.economy = p.legalBallsBowled > 0 ? Number(((p.runsConceded / p.legalBallsBowled) * 6).toFixed(2)) : 0;
    }

    return combinedStats;
  }

  public static calculateLeaderboards(match: Match): MatchLeaderboards {
    const allStats = Object.values(this.calculateAggregatedStats(match));

    const mostRuns = [...allStats]
      .filter((s) => s.runs > 0)
      .sort((a, b) => b.runs - a.runs)
      .slice(0, 5)
      .map((s) => ({
        playerId: s.playerId,
        playerName: s.playerName,
        teamName: s.teamName,
        runs: s.runs,
        balls: s.ballsFaced,
        strikeRate: s.strikeRate
      }));

    const highestScore = [...allStats]
      .filter((s) => s.runs > 0)
      .sort((a, b) => b.highestScore - a.highestScore)
      .slice(0, 5)
      .map((s) => ({
        playerId: s.playerId,
        playerName: s.playerName,
        teamName: s.teamName,
        runs: s.highestScore,
        isNotOut: s.isNotOut
      }));

    const bestStrikeRate = [...allStats]
      .filter((s) => s.ballsFaced >= 5)
      .sort((a, b) => b.strikeRate - a.strikeRate)
      .slice(0, 5)
      .map((s) => ({
        playerId: s.playerId,
        playerName: s.playerName,
        teamName: s.teamName,
        strikeRate: s.strikeRate,
        runs: s.runs,
        balls: s.ballsFaced
      }));

    const mostFours = [...allStats]
      .filter((s) => s.fours > 0)
      .sort((a, b) => b.fours - a.fours)
      .slice(0, 5)
      .map((s) => ({
        playerId: s.playerId,
        playerName: s.playerName,
        teamName: s.teamName,
        fours: s.fours
      }));

    const mostSixes = [...allStats]
      .filter((s) => s.sixes > 0)
      .sort((a, b) => b.sixes - a.sixes)
      .slice(0, 5)
      .map((s) => ({
        playerId: s.playerId,
        playerName: s.playerName,
        teamName: s.teamName,
        sixes: s.sixes
      }));

    const mostWickets = [...allStats]
      .filter((s) => s.wickets > 0)
      .sort((a, b) => b.wickets - a.wickets || a.runsConceded - b.runsConceded)
      .slice(0, 5)
      .map((s) => ({
        playerId: s.playerId,
        playerName: s.playerName,
        teamName: s.teamName,
        wickets: s.wickets,
        runs: s.runsConceded,
        overs: s.overs
      }));

    const bestEconomy = [...allStats]
      .filter((s) => s.legalBallsBowled >= 6)
      .sort((a, b) => a.economy - b.economy)
      .slice(0, 5)
      .map((s) => ({
        playerId: s.playerId,
        playerName: s.playerName,
        teamName: s.teamName,
        economy: s.economy,
        overs: s.overs,
        runs: s.runsConceded
      }));

    const bestBowlingFigures = [...allStats]
      .filter((s) => s.wickets > 0)
      .sort((a, b) => b.wickets - a.wickets || a.runsConceded - b.runsConceded)
      .slice(0, 5)
      .map((s) => ({
        playerId: s.playerId,
        playerName: s.playerName,
        teamName: s.teamName,
        figures: s.bestBowlingFigures,
        wickets: s.wickets,
        runs: s.runsConceded
      }));

    return {
      mostRuns,
      highestScore,
      bestStrikeRate,
      mostFours,
      mostSixes,
      mostWickets,
      bestEconomy,
      bestBowlingFigures
    };
  }

  /**
   * Calculates team-wise and combined statistics for designated Joker players in a match
   */
  public static calculateJokerStats(match: Match): JokerCombinedPerformance[] {
    const jokerIds = match.jokerPlayerIds || [];
    if (jokerIds.length === 0) return [];

    const playerMap: Record<string, string> = {};
    for (const p of [...match.teamA.players, ...match.teamB.players]) {
      playerMap[p.id] = p.name;
    }

    const inn1 = match.innings1;
    const inn2 = match.innings2;

    return jokerIds.map((playerId) => {
      const playerName = playerMap[playerId] || `Player ${playerId.slice(0, 4)}`;

      // When did Team A bat / bowl?
      const teamABattingInn =
        inn1?.battingTeamId === match.teamA.id
          ? inn1
          : inn2?.battingTeamId === match.teamA.id
          ? inn2
          : null;
      const teamABowlingInn =
        inn1?.bowlingTeamId === match.teamA.id
          ? inn1
          : inn2?.bowlingTeamId === match.teamA.id
          ? inn2
          : null;

      // When did Team B bat / bowl?
      const teamBBattingInn =
        inn1?.battingTeamId === match.teamB.id
          ? inn1
          : inn2?.battingTeamId === match.teamB.id
          ? inn2
          : null;
      const teamBBowlingInn =
        inn1?.bowlingTeamId === match.teamB.id
          ? inn1
          : inn2?.bowlingTeamId === match.teamB.id
          ? inn2
          : null;

      // Extract stats for Team A
      const teamABatter = teamABattingInn?.battingStats[playerId];
      const teamABowler = teamABowlingInn?.bowlingStats[playerId];

      const aRuns = teamABatter?.runs || 0;
      const aBalls = teamABatter?.ballsFaced || 0;
      const aFours = teamABatter?.fours || 0;
      const aSixes = teamABatter?.sixes || 0;
      const aStrikeRate = aBalls > 0 ? Number(((aRuns / aBalls) * 100).toFixed(2)) : 0;
      const aIsOut = !!teamABatter?.isOut;
      const aDismissalText =
        teamABatter?.dismissal?.description ||
        (teamABatter?.isOut ? teamABatter.dismissal?.type.replace(/_/g, ' ') : 'Not Out');

      const aLegalBalls = teamABowler?.legalBallsBowled || 0;
      const aOvers =
        teamABowler?.overs || `${Math.floor(aLegalBalls / 6)}.${aLegalBalls % 6}`;
      const aMaidens = teamABowler?.maidens || 0;
      const aRunsConceded = teamABowler?.runsConceded || 0;
      const aWickets = teamABowler?.wickets || 0;
      const aEconomy =
        aLegalBalls > 0 ? Number(((aRunsConceded / aLegalBalls) * 6).toFixed(2)) : 0;
      const aBestBowling = `${aWickets}/${aRunsConceded}`;

      const teamAStats: JokerTeamPerformance = {
        teamId: match.teamA.id,
        teamName: match.teamA.name,
        runs: aRuns,
        ballsFaced: aBalls,
        fours: aFours,
        sixes: aSixes,
        strikeRate: aStrikeRate,
        isOut: aIsOut,
        dismissalText: aDismissalText,
        overs: aOvers,
        legalBallsBowled: aLegalBalls,
        maidens: aMaidens,
        runsConceded: aRunsConceded,
        wickets: aWickets,
        economy: aEconomy,
        bestBowlingFigures: aBestBowling
      };

      // Extract stats for Team B
      const teamBBatter = teamBBattingInn?.battingStats[playerId];
      const teamBBowler = teamBBowlingInn?.bowlingStats[playerId];

      const bRuns = teamBBatter?.runs || 0;
      const bBalls = teamBBatter?.ballsFaced || 0;
      const bFours = teamBBatter?.fours || 0;
      const bSixes = teamBBatter?.sixes || 0;
      const bStrikeRate = bBalls > 0 ? Number(((bRuns / bBalls) * 100).toFixed(2)) : 0;
      const bIsOut = !!teamBBatter?.isOut;
      const bDismissalText =
        teamBBatter?.dismissal?.description ||
        (teamBBatter?.isOut ? teamBBatter.dismissal?.type.replace(/_/g, ' ') : 'Not Out');

      const bLegalBalls = teamBBowler?.legalBallsBowled || 0;
      const bOvers =
        teamBBowler?.overs || `${Math.floor(bLegalBalls / 6)}.${bLegalBalls % 6}`;
      const bMaidens = teamBBowler?.maidens || 0;
      const bRunsConceded = teamBBowler?.runsConceded || 0;
      const bWickets = teamBBowler?.wickets || 0;
      const bEconomy =
        bLegalBalls > 0 ? Number(((bRunsConceded / bLegalBalls) * 6).toFixed(2)) : 0;
      const bBestBowling = `${bWickets}/${bRunsConceded}`;

      const teamBStats: JokerTeamPerformance = {
        teamId: match.teamB.id,
        teamName: match.teamB.name,
        runs: bRuns,
        ballsFaced: bBalls,
        fours: bFours,
        sixes: bSixes,
        strikeRate: bStrikeRate,
        isOut: bIsOut,
        dismissalText: bDismissalText,
        overs: bOvers,
        legalBallsBowled: bLegalBalls,
        maidens: bMaidens,
        runsConceded: bRunsConceded,
        wickets: bWickets,
        economy: bEconomy,
        bestBowlingFigures: bBestBowling
      };

      // Combined calculation
      const combRuns = aRuns + bRuns;
      const combBalls = aBalls + bBalls;
      const combFours = aFours + bFours;
      const combSixes = aSixes + bSixes;
      const combStrikeRate = combBalls > 0 ? Number(((combRuns / combBalls) * 100).toFixed(2)) : 0;

      const combLegalBalls = aLegalBalls + bLegalBalls;
      const combOvers = `${Math.floor(combLegalBalls / 6)}.${combLegalBalls % 6}`;
      const combMaidens = aMaidens + bMaidens;
      const combRunsConceded = aRunsConceded + bRunsConceded;
      const combWickets = aWickets + bWickets;
      const combEconomy =
        combLegalBalls > 0 ? Number(((combRunsConceded / combLegalBalls) * 6).toFixed(2)) : 0;

      let bestBowlingFigures = '0/0';
      if (
        aWickets > bWickets ||
        (aWickets === bWickets && aRunsConceded <= bRunsConceded && aLegalBalls > 0)
      ) {
        bestBowlingFigures = aBestBowling;
      } else if (bLegalBalls > 0) {
        bestBowlingFigures = bBestBowling;
      }

      return {
        playerId,
        playerName,
        teamAStats,
        teamBStats,
        combined: {
          runs: combRuns,
          ballsFaced: combBalls,
          fours: combFours,
          sixes: combSixes,
          strikeRate: combStrikeRate,
          overs: combOvers,
          legalBallsBowled: combLegalBalls,
          maidens: combMaidens,
          runsConceded: combRunsConceded,
          wickets: combWickets,
          economy: combEconomy,
          bestBowlingFigures
        }
      };
    });
  }
}

