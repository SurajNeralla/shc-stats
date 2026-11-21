import { BallEvent, InningsState, Match } from '../types/cricket';
import { BOWLER_CREDITED_DISMISSALS } from './bowlingCalculator';

export type MilestoneType =
  | 'half_century'
  | 'century'
  | 'fifer'
  | 'three_wickets'
  | 'hat_trick'
  | 'maiden_over';

export interface MilestoneEvent {
  type: MilestoneType;
  title: string;
  playerName: string;
  details: string;
  badge: string;
}

export class MilestoneDetector {
  /**
   * Checks if the newly recorded delivery triggered any landmark milestones
   */
  public static detectMilestone(
    previousMatch: Match,
    updatedMatch: Match,
    lastBall: BallEvent
  ): MilestoneEvent | null {
    const prevInn =
      lastBall.inningsNumber === 1 ? previousMatch.innings1 : previousMatch.innings2;
    const currInn =
      lastBall.inningsNumber === 1 ? updatedMatch.innings1 : updatedMatch.innings2;

    if (!prevInn || !currInn) return null;

    // 1. Batting 50 or 100 check
    const strikerId = lastBall.strikerId;
    const prevBatter = prevInn.battingStats[strikerId];
    const currBatter = currInn.battingStats[strikerId];

    if (currBatter) {
      const prevRuns = prevBatter ? prevBatter.runs : 0;
      const currRuns = currBatter.runs;

      // Reached 100
      if (prevRuns < 100 && currRuns >= 100) {
        return {
          type: 'century',
          title: 'MAGNIFICENT CENTURY! 💯',
          playerName: currBatter.playerName,
          details: `Magnificent 100 reached in just ${currBatter.ballsFaced} balls with ${currBatter.fours} fours and ${currBatter.sixes} sixes!`,
          badge: '💯'
        };
      }

      // Reached 50
      if (prevRuns < 50 && currRuns >= 50) {
        return {
          type: 'half_century',
          title: 'BRILLIANT HALF-CENTURY! 🏏',
          playerName: currBatter.playerName,
          details: `Solid fifty reached in ${currBatter.ballsFaced} balls (SR: ${currBatter.strikeRate})!`,
          badge: '⭐ 50'
        };
      }
    }

    // 2. Bowling Milestones: Hat-trick & Wicket hauls
    const bowlerId = lastBall.bowlerId;
    const prevBowler = prevInn.bowlingStats[bowlerId];
    const currBowler = currInn.bowlingStats[bowlerId];

    if (currBowler && lastBall.isWicket && lastBall.dismissal) {
      const isBowlerWicket = BOWLER_CREDITED_DISMISSALS.includes(lastBall.dismissal.type);

      if (isBowlerWicket) {
        // Check for Hat-trick:
        // Filter all ball events for this bowler in chronological order
        const bowlerBalls = updatedMatch.ballEvents.filter(
          (b) => b.bowlerId === bowlerId && b.inningsNumber === lastBall.inningsNumber
        );

        if (bowlerBalls.length >= 3) {
          const lastThree = bowlerBalls.slice(-3);
          const allThreeWickets = lastThree.every(
            (b) => b.isWicket && b.dismissal && BOWLER_CREDITED_DISMISSALS.includes(b.dismissal.type)
          );

          if (allThreeWickets) {
            return {
              type: 'hat_trick',
              title: 'HAT-TRICK! 🎩🔥',
              playerName: currBowler.playerName,
              details: `Sensational hat-trick! 3 wickets in 3 consecutive deliveries by ${currBowler.playerName}!`,
              badge: '🎩🔥'
            };
          }
        }

        // 5-Wicket Haul (Fifer)
        const prevWkts = prevBowler ? prevBowler.wickets : 0;
        if (prevWkts < 5 && currBowler.wickets >= 5) {
          return {
            type: 'fifer',
            title: '5-WICKET HAUL (FIFER)! 🌟',
            playerName: currBowler.playerName,
            details: `Sensational bowling! Figures of ${currBowler.wickets}/${currBowler.runsConceded} in ${currBowler.overs} overs!`,
            badge: '🌟 5W'
          };
        }

        // 3-Wicket Burst
        if (prevWkts < 3 && currBowler.wickets === 3) {
          return {
            type: 'three_wickets',
            title: '3-WICKET BURST! 🎯',
            playerName: currBowler.playerName,
            details: `Top-tier bowling! 3 wickets taken for ${currBowler.runsConceded} runs.`,
            badge: '🎯 3W'
          };
        }
      }
    }

    // 3. Maiden Over Check
    if (
      lastBall.isLegalDelivery &&
      currInn.legalDeliveries > 0 &&
      currInn.legalDeliveries % 6 === 0
    ) {
      const prevMaidens = prevBowler ? prevBowler.maidens : 0;
      if (currBowler && currBowler.maidens > prevMaidens) {
        return {
          type: 'maiden_over',
          title: 'MAIDEN OVER! 🛡️',
          playerName: currBowler.playerName,
          details: `Spot on discipline! 6 legal deliveries bowled with 0 runs conceded!`,
          badge: '🛡️ M'
        };
      }
    }

    return null;
  }
}

