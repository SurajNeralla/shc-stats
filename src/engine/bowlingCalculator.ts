import { BallEvent, BowlerInningsStats, DismissalType } from '../types/cricket';

export const BOWLER_CREDITED_DISMISSALS: DismissalType[] = [
  'bowled',
  'caught',
  'caught_and_bowled',
  'lbw',
  'stumped',
  'hit_wicket'
];

export class BowlingCalculator {
  public static calculateBowlingStats(
    events: BallEvent[],
    playerNames: Record<string, string>
  ): Record<string, BowlerInningsStats> {
    const statsMap: Record<string, BowlerInningsStats> = {};

    const ensureBowler = (bowlerId: string): BowlerInningsStats => {
      if (!statsMap[bowlerId]) {
        statsMap[bowlerId] = {
          playerId: bowlerId,
          playerName: playerNames[bowlerId] || `Bowler ${bowlerId.slice(0, 4)}`,
          overs: '0.0',
          completedOvers: 0,
          legalBallsBowled: 0,
          maidens: 0,
          runsConceded: 0,
          wickets: 0,
          economy: 0,
          wides: 0,
          noBalls: 0,
          dots: 0,
          foursConceded: 0,
          sixesConceded: 0
        };
      }
      return statsMap[bowlerId];
    };

    // Track runs and legal balls per over per bowler for maiden calculation
    // key: `${bowlerId}-${overNumber}`
    const overMap: Record<string, { legalBalls: number; bowlerRuns: number; bowlerId: string }> = {};

    for (const ball of events) {
      const bowler = ensureBowler(ball.bowlerId);
      const overKey = `${ball.bowlerId}-${ball.overNumber}`;
      if (!overMap[overKey]) {
        overMap[overKey] = { legalBalls: 0, bowlerRuns: 0, bowlerId: ball.bowlerId };
      }

      // Legal balls
      if (ball.isLegalDelivery) {
        bowler.legalBallsBowled += 1;
        overMap[overKey].legalBalls += 1;
      }

      // Runs charged to bowler:
      // Batter runs + Wide runs + No Ball runs.
      // Byes and Leg Byes are fielding extras, NOT charged to the bowler.
      // Penalty runs are match extras, NOT charged to bowler.
      let runsConcededOnBall = ball.batterRuns;
      if (ball.extraType === 'wide' || ball.extraType === 'noBall') {
        runsConcededOnBall += ball.extraRuns;
      }

      bowler.runsConceded += runsConcededOnBall;
      overMap[overKey].bowlerRuns += runsConcededOnBall;

      // Track dots (legal ball with 0 total runs conceded)
      if (ball.isLegalDelivery && ball.totalRuns === 0) {
        bowler.dots += 1;
      }

      // Extras breakdown
      if (ball.extraType === 'wide') {
        bowler.wides += 1;
      } else if (ball.extraType === 'noBall') {
        bowler.noBalls += 1;
      }

      // Boundaries conceded
      if (ball.isBoundaryFour) {
        bowler.foursConceded += 1;
      }
      if (ball.isBoundarySix) {
        bowler.sixesConceded += 1;
      }

      // Wickets check
      if (ball.isWicket && ball.dismissal) {
        if (BOWLER_CREDITED_DISMISSALS.includes(ball.dismissal.type)) {
          bowler.wickets += 1;
        }
      }
    }

    // Calculate maidens from overMap:
    // A maiden is an over with exactly 6 legal balls and 0 runs conceded by the bowler
    for (const key of Object.keys(overMap)) {
      const entry = overMap[key];
      if (entry.legalBalls === 6 && entry.bowlerRuns === 0) {
        if (statsMap[entry.bowlerId]) {
          statsMap[entry.bowlerId].maidens += 1;
        }
      }
    }

    // Finalize overs string and economy
    for (const bowlerId of Object.keys(statsMap)) {
      const b = statsMap[bowlerId];
      const fullOvers = Math.floor(b.legalBallsBowled / 6);
      const remainingBalls = b.legalBallsBowled % 6;
      b.completedOvers = fullOvers;
      b.overs = `${fullOvers}.${remainingBalls}`;
      b.economy =
        b.legalBallsBowled > 0
          ? Number(((b.runsConceded / b.legalBallsBowled) * 6).toFixed(2))
          : 0;
    }

    return statsMap;
  }
}

