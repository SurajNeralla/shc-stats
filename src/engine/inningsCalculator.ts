import {
  BallEvent,
  FallOfWicket,
  InningsState,
  MatchSettings,
  OverSummary,
  Partnership
} from '../types/cricket';
import { BattingCalculator } from './battingCalculator';
import { BowlingCalculator } from './bowlingCalculator';
import { CommentaryGenerator } from './commentaryGenerator';

export class InningsCalculator {
  public static calculateInningsState(
    inningsId: string,
    matchId: string,
    inningsNumber: 1 | 2,
    battingTeamId: string,
    bowlingTeamId: string,
    events: BallEvent[],
    playerNames: Record<string, string>,
    settings: MatchSettings,
    targetScore?: number,
    initialStrikerId?: string,
    initialNonStrikerId?: string,
    initialBowlerId?: string
  ): InningsState {
    let totalRuns = 0;
    let totalWickets = 0;
    let legalDeliveries = 0;

    let currentStrikerId = initialStrikerId || null;
    let currentNonStrikerId = initialNonStrikerId || null;
    let currentBowlerId = initialBowlerId || null;

    const fallOfWickets: FallOfWicket[] = [];
    const partnerships: Partnership[] = [];
    const oversSummaries: OverSummary[] = [];

    const extras = {
      wides: 0,
      noBalls: 0,
      byes: 0,
      legByes: 0,
      penalties: 0,
      total: 0
    };

    let pRuns = 0;
    let pBalls = 0;
    let pBatter1Runs = 0;
    let pBatter1Balls = 0;
    let pBatter2Runs = 0;
    let pBatter2Balls = 0;

    let currentOverBalls: BallEvent[] = [];
    let currentOverNumber = 0;
    let overRuns = 0;
    let overWickets = 0;
    let overBowlerId = initialBowlerId || '';

    let isFreeHitActive = false;

    // Process every ball chronologically
    for (let i = 0; i < events.length; i++) {
      const ball = events[i];

      totalRuns += ball.totalRuns;

      // Extras breakdown
      if (ball.extraType === 'wide') {
        extras.wides += ball.extraRuns;
        extras.total += ball.extraRuns;
      } else if (ball.extraType === 'noBall') {
        extras.noBalls += 1;
        extras.total += 1;
        if (ball.extraRuns > 1) {
          extras.total += ball.extraRuns - 1;
        }
      } else if (ball.extraType === 'bye') {
        extras.byes += ball.extraRuns;
        extras.total += ball.extraRuns;
      } else if (ball.extraType === 'legBye') {
        extras.legByes += ball.extraRuns;
        extras.total += ball.extraRuns;
      } else if (ball.extraType === 'penalty') {
        extras.penalties += ball.extraRuns;
        extras.total += ball.extraRuns;
      }

      // Legal delivery
      if (ball.isLegalDelivery) {
        legalDeliveries += 1;
      }

      // Update current players
      currentStrikerId = ball.strikerId;
      currentNonStrikerId = ball.nonStrikerId;
      currentBowlerId = ball.bowlerId;
      overBowlerId = ball.bowlerId;

      // Free hit determination for NEXT delivery
      if (settings.isFreeHitEnabled) {
        isFreeHitActive = ball.extraType === 'noBall';
      }

      // Over collection
      currentOverBalls.push(ball);
      overRuns += ball.totalRuns;

      // Partnership tracking
      pRuns += ball.totalRuns;
      if (ball.extraType !== 'wide') {
        pBalls += 1;
      }

      if (ball.strikerId === currentStrikerId) {
        pBatter1Runs += ball.batterRuns;
        if (ball.extraType !== 'wide') pBatter1Balls += 1;
      } else {
        pBatter2Runs += ball.batterRuns;
        if (ball.extraType !== 'wide') pBatter2Balls += 1;
      }

      // Wicket handling
      if (ball.isWicket && ball.dismissal) {
        if (ball.dismissal.type !== 'retired_hurt') {
          totalWickets += 1;
          overWickets += 1;

          const fowOvers = `${Math.floor(legalDeliveries / 6)}.${legalDeliveries % 6}`;
          fallOfWickets.push({
            wicketNumber: totalWickets,
            teamRuns: totalRuns,
            overs: fowOvers,
            dismissedPlayerId: ball.dismissal.dismissedPlayerId,
            dismissedPlayerName:
              playerNames[ball.dismissal.dismissedPlayerId] ||
              `Player ${ball.dismissal.dismissedPlayerId.slice(0, 4)}`,
            partnershipRuns: pRuns,
            partnershipBalls: pBalls
          });

          // Save completed partnership
          partnerships.push({
            batter1Id: currentStrikerId || '',
            batter1Name: playerNames[currentStrikerId || ''] || 'Batter 1',
            batter1Runs: pBatter1Runs,
            batter1Balls: pBatter1Balls,
            batter2Id: currentNonStrikerId || '',
            batter2Name: playerNames[currentNonStrikerId || ''] || 'Batter 2',
            batter2Runs: pBatter2Runs,
            batter2Balls: pBatter2Balls,
            totalRuns: pRuns,
            totalBalls: pBalls,
            isCurrent: false
          });

          // Reset partnership tracking for next pair
          pRuns = 0;
          pBalls = 0;
          pBatter1Runs = 0;
          pBatter1Balls = 0;
          pBatter2Runs = 0;
          pBatter2Balls = 0;
        }
      }

      // Over completion (every 6 legal deliveries)
      const isOverComplete = legalDeliveries > 0 && legalDeliveries % 6 === 0 && ball.isLegalDelivery;
      if (isOverComplete) {
        const completedOverNum = Math.floor(legalDeliveries / 6) - 1;
        const bowlerName = playerNames[overBowlerId] || 'Bowler';
        const overSequence = currentOverBalls.map((b) => CommentaryGenerator.formatBallToken(b));
        const summaryText = CommentaryGenerator.generateOverSummary(
          completedOverNum,
          overRuns,
          overWickets,
          bowlerName,
          overSequence,
          totalRuns,
          totalWickets
        );

        oversSummaries.push({
          overNumber: completedOverNum,
          bowlerId: overBowlerId,
          bowlerName,
          runs: overRuns,
          wickets: overWickets,
          balls: [...currentOverBalls],
          cumulativeRuns: totalRuns,
          cumulativeWickets: totalWickets,
          runRate: Number(((totalRuns / legalDeliveries) * 6).toFixed(2)),
          summaryText,
          overSequence
        });

        currentOverBalls = [];
        overRuns = 0;
        overWickets = 0;
        currentOverNumber += 1;
      }
    }

    // Current active partnership
    const currentPartnership: Partnership | null =
      currentStrikerId && currentNonStrikerId
        ? {
            batter1Id: currentStrikerId,
            batter1Name: playerNames[currentStrikerId] || 'Striker',
            batter1Runs: pBatter1Runs,
            batter1Balls: pBatter1Balls,
            batter2Id: currentNonStrikerId,
            batter2Name: playerNames[currentNonStrikerId] || 'Non-Striker',
            batter2Runs: pBatter2Runs,
            batter2Balls: pBatter2Balls,
            totalRuns: pRuns,
            totalBalls: pBalls,
            isCurrent: true
          }
        : null;

    // Batting and Bowling calculated stats
    const battingStats = BattingCalculator.calculateBattingStats(
      events,
      playerNames,
      [initialStrikerId, initialNonStrikerId].filter(Boolean) as string[]
    );

    // Mark who is currently on strike
    if (currentStrikerId && battingStats[currentStrikerId]) {
      battingStats[currentStrikerId].isOnStrike = true;
    }

    const bowlingStats = BowlingCalculator.calculateBowlingStats(events, playerNames);

    // Overs formatted
    const fullOvers = Math.floor(legalDeliveries / 6);
    const ballsInOver = legalDeliveries % 6;
    const oversFormatted = `${fullOvers}.${ballsInOver}`;

    // Completion checks
    let isCompleted = false;
    let completionReason: string | undefined = undefined;

    // 1. All out (totalWickets >= max wickets)
    if (totalWickets >= settings.wicketsPerInnings) {
      isCompleted = true;
      completionReason = 'All out';
    }

    // 2. Overs completed
    if (fullOvers >= settings.totalOvers) {
      isCompleted = true;
      completionReason = 'Overs completed';
    }

    // 3. Innings 2 target achieved
    if (inningsNumber === 2 && targetScore !== undefined && totalRuns >= targetScore) {
      isCompleted = true;
      completionReason = 'Target reached';
    }

    return {
      id: inningsId,
      matchId,
      inningsNumber,
      battingTeamId,
      bowlingTeamId,
      totalRuns,
      totalWickets,
      legalDeliveries,
      oversFormatted,
      currentOverDeliveries: currentOverBalls,
      currentStrikerId,
      currentNonStrikerId,
      currentBowlerId,
      battingStats,
      bowlingStats,
      fallOfWickets,
      partnerships,
      currentPartnership,
      oversSummaries,
      extrasBreakdown: extras,
      isCompleted,
      completionReason,
      isFreeHitActive
    };
  }
}

