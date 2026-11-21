import { InningsState, MatchResult, Team } from '../types/cricket';

export class MatchResultCalculator {
  public static calculateResult(
    teamA: Team,
    teamB: Team,
    innings1: InningsState,
    innings2?: InningsState,
    maxWickets: number = 10
  ): MatchResult {
    // If innings 1 is not completed yet
    if (!innings1.isCompleted) {
      return {
        isCompleted: false,
        summary: `1st Innings in progress: ${innings1.totalRuns}/${innings1.totalWickets} (${innings1.oversFormatted} ov)`
      };
    }

    // If innings 1 completed, but innings 2 hasn't started or has no balls
    const target = innings1.totalRuns + 1;
    const battingTeamInnings2 = innings1.battingTeamId === teamA.id ? teamB : teamA;
    const bowlingTeamInnings2 = innings1.battingTeamId === teamA.id ? teamA : teamB;

    if (!innings2 || (innings2.legalDeliveries === 0 && innings2.totalRuns === 0)) {
      return {
        isCompleted: false,
        summary: `Innings break: ${battingTeamInnings2.name} need ${target} runs to win.`
      };
    }

    // If innings 2 is completed or target achieved
    if (innings2.totalRuns >= target) {
      const wicketsLost = innings2.totalWickets;
      const wicketsRemaining = Math.max(0, maxWickets - wicketsLost);
      const margin = `${wicketsRemaining} wicket${wicketsRemaining === 1 ? '' : 's'}`;
      const winner = battingTeamInnings2;

      return {
        isCompleted: true,
        winnerTeamId: winner.id,
        winnerTeamName: winner.name,
        margin,
        summary: `${winner.name} won by ${margin}!`
      };
    }

    if (innings2.isCompleted) {
      if (innings2.totalRuns === innings1.totalRuns) {
        return {
          isCompleted: true,
          margin: 'Super Over / Tie',
          summary: `Match Tied! Both teams scored ${innings1.totalRuns} runs.`
        };
      }

      if (innings2.totalRuns < innings1.totalRuns) {
        const runDiff = innings1.totalRuns - innings2.totalRuns;
        const margin = `${runDiff} run${runDiff === 1 ? '' : 's'}`;
        const winner = bowlingTeamInnings2;

        return {
          isCompleted: true,
          winnerTeamId: winner.id,
          winnerTeamName: winner.name,
          margin,
          summary: `${winner.name} won by ${margin}!`
        };
      }
    }

    // Innings 2 is still in progress
    const runsNeeded = target - innings2.totalRuns;
    return {
      isCompleted: false,
      summary: `${battingTeamInnings2.name} need ${runsNeeded} runs to win.`
    };
  }
}

