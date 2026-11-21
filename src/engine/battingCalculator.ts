import { BallEvent, BatterInningsStats } from '../types/cricket';

export class BattingCalculator {
  /**
   * Calculates batting statistics for all batters who appeared in the given list of ball events.
   */
  public static calculateBattingStats(
    events: BallEvent[],
    playerNames: Record<string, string>,
    initialBattersOrder: string[] = []
  ): Record<string, BatterInningsStats> {
    const statsMap: Record<string, BatterInningsStats> = {};

    let battingPosition = 1;

    // Helper to initialize batter entry if not present
    const ensureBatter = (playerId: string): BatterInningsStats => {
      if (!statsMap[playerId]) {
        statsMap[playerId] = {
          playerId,
          playerName: playerNames[playerId] || `Player ${playerId.slice(0, 4)}`,
          runs: 0,
          ballsFaced: 0,
          fours: 0,
          sixes: 0,
          strikeRate: 0,
          isOut: false,
          dismissal: undefined,
          battingPosition: battingPosition++,
          isOnStrike: false
        };
      }
      return statsMap[playerId];
    };

    // First ensure openers from order
    for (const batterId of initialBattersOrder) {
      if (batterId) {
        ensureBatter(batterId);
      }
    }

    // Process all chronological deliveries
    for (const ball of events) {
      const striker = ensureBatter(ball.strikerId);
      ensureBatter(ball.nonStrikerId);

      // Runs scored by the batter
      striker.runs += ball.batterRuns;

      // Ball faced:
      // In standard cricket rules, wide deliveries do NOT count as balls faced.
      // Legal deliveries, no-balls, byes, leg-byes all count as a ball faced by the striker.
      if (ball.extraType !== 'wide') {
        striker.ballsFaced += 1;
      }

      // Boundaries
      if (ball.isBoundaryFour) {
        striker.fours += 1;
      }
      if (ball.isBoundarySix) {
        striker.sixes += 1;
      }

      // Dismissal check
      if (ball.isWicket && ball.dismissal) {
        const outPlayerId = ball.dismissal.dismissedPlayerId;
        const outBatter = ensureBatter(outPlayerId);

        // Retired hurt does not count as out / wicket in cricket statistics
        if (ball.dismissal.type === 'retired_hurt') {
          outBatter.isOut = false;
          outBatter.dismissal = ball.dismissal;
        } else {
          outBatter.isOut = true;
          outBatter.dismissal = ball.dismissal;
        }
      }
    }

    // Calculate final strike rates
    for (const playerId of Object.keys(statsMap)) {
      const batter = statsMap[playerId];
      batter.strikeRate =
        batter.ballsFaced > 0
          ? Number(((batter.runs / batter.ballsFaced) * 100).toFixed(2))
          : 0;
    }

    return statsMap;
  }
}

