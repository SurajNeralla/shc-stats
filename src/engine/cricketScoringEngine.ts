import {
  BallEvent,
  DeliveryLength,
  DismissalInfo,
  DismissalType,
  ExtraType,
  FieldingAction,
  InningsState,
  Match,
  MatchResult,
  MatchSettings,
  ShotDirection,
  ShotType
} from '../types/cricket';
import { DeliveryInput, EventValidator } from './eventValidator';
import { InningsCalculator } from './inningsCalculator';
import { MatchResultCalculator } from './matchResultCalculator';
import { CommentaryGenerator } from './commentaryGenerator';

export class CricketScoringEngine {
  /**
   * Generates natural commentary for a delivery based on runs, extras, wickets, and optional details
   */
  public static generateCommentary(
    batterName: string,
    bowlerName: string,
    batterRuns: number,
    extraType: ExtraType,
    extraRuns: number,
    isWicket: boolean,
    dismissal?: DismissalInfo,
    fielderName?: string,
    deliveryType?: DeliveryLength,
    shotType?: ShotType,
    shotDirection?: ShotDirection,
    fieldingAction?: FieldingAction
  ): string {
    return CommentaryGenerator.generateBallCommentary({
      batterName,
      bowlerName,
      batterRuns,
      extraType,
      extraRuns,
      isWicket,
      dismissal,
      fielderName,
      deliveryType,
      shotType,
      shotDirection,
      fieldingAction
    });
  }

  /**
   * Rebuilds the entire match state deterministically from ballEvents
   */
  public static rebuildMatchState(match: Match): Match {
    const playerNames: Record<string, string> = {};
    for (const p of [...match.teamA.players, ...match.teamB.players]) {
      playerNames[p.id] = p.name;
    }

    const enrichEvents = (events: BallEvent[]) => {
      let runTotal = 0;
      let wicketTotal = 0;
      return events.map((b) => {
        runTotal += b.totalRuns;
        if (b.isWicket && b.dismissal && b.dismissal.type !== 'retired_hurt') {
          wicketTotal += 1;
        }
        const deliveryResult =
          b.deliveryResult ||
          CommentaryGenerator.getDeliveryResult(
            b.batterRuns,
            b.extraType,
            b.extraRuns,
            b.isWicket,
            b.dismissal
          );

        return {
          ...b,
          deliveryResult,
          scoreAfterDelivery: b.scoreAfterDelivery || `${runTotal}/${wicketTotal}`
        };
      });
    };

    // Filter events by innings with progressive score
    const inn1Events = enrichEvents(match.ballEvents.filter((e) => e.inningsNumber === 1));
    const inn2Events = enrichEvents(match.ballEvents.filter((e) => e.inningsNumber === 2));
    const allEnrichedEvents = [...inn1Events, ...inn2Events];

    // Determine batting & bowling team for Innings 1
    const tossWinnerBatting = match.tossDecision === 'bat';
    const inn1BattingTeam = (
      tossWinnerBatting
        ? match.tossWinnerId === match.teamA.id
        : match.tossWinnerId !== match.teamA.id
    )
      ? match.teamA
      : match.teamB;
    const inn1BowlingTeam = inn1BattingTeam.id === match.teamA.id ? match.teamB : match.teamA;

    // Determine openers for Innings 1
    const inn1InitialStriker = match.innings1?.currentStrikerId || match.playingXI_A[0] || '';
    const inn1InitialNonStriker = match.innings1?.currentNonStrikerId || match.playingXI_A[1] || '';
    const inn1InitialBowler = match.innings1?.currentBowlerId || match.playingXI_B[0] || '';

    const updatedInnings1 = InningsCalculator.calculateInningsState(
      match.innings1?.id || 'inn-1',
      match.id,
      1,
      inn1BattingTeam.id,
      inn1BowlingTeam.id,
      inn1Events,
      playerNames,
      match.settings,
      undefined,
      inn1InitialStriker,
      inn1InitialNonStriker,
      inn1InitialBowler
    );

    // If match moved to innings 2 or manually declared, innings 1 is marked completed
    if (match.currentInningsNumber === 2 || match.innings1?.isCompleted) {
      updatedInnings1.isCompleted = true;
      if (!updatedInnings1.completionReason) {
        updatedInnings1.completionReason = 'Innings completed';
      }
    }

    // Determine Innings 2 state if applicable
    let updatedInnings2: InningsState | undefined = undefined;
    if (match.currentInningsNumber === 2 || inn2Events.length > 0 || match.innings2) {
      const inn2BattingTeam = inn1BowlingTeam;
      const inn2BowlingTeam = inn1BattingTeam;
      const targetScore = updatedInnings1.totalRuns + 1;

      const inn2InitialStriker = match.innings2?.currentStrikerId || '';
      const inn2InitialNonStriker = match.innings2?.currentNonStrikerId || '';
      const inn2InitialBowler = match.innings2?.currentBowlerId || '';

      updatedInnings2 = InningsCalculator.calculateInningsState(
        match.innings2?.id || 'inn-2',
        match.id,
        2,
        inn2BattingTeam.id,
        inn2BowlingTeam.id,
        inn2Events,
        playerNames,
        match.settings,
        targetScore,
        inn2InitialStriker,
        inn2InitialNonStriker,
        inn2InitialBowler
      );
    }

    // Match Result
    const result = MatchResultCalculator.calculateResult(
      match.teamA,
      match.teamB,
      updatedInnings1,
      updatedInnings2,
      match.settings.wicketsPerInnings
    );

    let matchStatus = match.status;
    if (result.isCompleted) {
      matchStatus = 'completed';
    } else if (match.ballEvents.length > 0) {
      matchStatus = 'live';
    }

    return {
      ...match,
      ballEvents: allEnrichedEvents,
      status: matchStatus,
      innings1: updatedInnings1,
      innings2: updatedInnings2,
      result,
      updatedAt: new Date().toISOString()
    };
  }

  /**
   * Record a new delivery ball-by-ball
   */
  public static recordDelivery(
    match: Match,
    input: DeliveryInput,
    incomingBatterId?: string
  ): { updatedMatch: Match; newEvent: BallEvent } {
    const currentInnings =
      match.currentInningsNumber === 1 ? match.innings1 : match.innings2;

    if (!currentInnings) {
      throw new Error('Current innings is not initialized.');
    }

    if (currentInnings.isCompleted) {
      throw new Error('Innings is already completed.');
    }

    // Free hit status
    const isFreeHit = currentInnings.isFreeHitActive;

    // Validate delivery
    const validation = EventValidator.validateDeliveryInput(input, match.settings, isFreeHit);
    if (!validation.isValid) {
      throw new Error(validation.errors.join(' '));
    }

    // Calculate runs & legality
    const isLegalDelivery = input.extraType !== 'wide' && input.extraType !== 'noBall';
    let extraRuns = input.extraRuns || 0;

    if (input.extraType === 'wide' && extraRuns === 0) {
      extraRuns = match.settings.wideRuns;
    } else if (input.extraType === 'noBall' && extraRuns === 0) {
      extraRuns = match.settings.noBallRuns;
    }

    const totalRuns = input.batterRuns + extraRuns;

    // Delivery numbers
    const currentOverNumber = Math.floor(currentInnings.legalDeliveries / 6);
    const deliveryNumber = (currentInnings.legalDeliveries % 6) + (isLegalDelivery ? 1 : 0);

    const ballInOverCount = currentInnings.currentOverDeliveries.length + 1;
    const eventSequence = match.ballEvents.length + 1;

    // Player names for commentary
    const allPlayers = [...match.teamA.players, ...match.teamB.players];
    const striker = allPlayers.find((p) => p.id === input.strikerId);
    const nonStriker = allPlayers.find((p) => p.id === input.nonStrikerId);
    const bowler = allPlayers.find((p) => p.id === input.bowlerId);
    const fielder = input.fielderId
      ? allPlayers.find((p) => p.id === input.fielderId)
      : undefined;

    // Dismissal
    let dismissal: DismissalInfo | undefined = undefined;
    if (input.isWicket && input.dismissalType && input.dismissedPlayerId) {
      dismissal = {
        type: input.dismissalType,
        dismissedPlayerId: input.dismissedPlayerId,
        fielderId: input.fielderId,
        bowlerId: input.bowlerId
      };
    }

    // Boundaries
    const isBoundaryFour = input.batterRuns === 4;
    const isBoundarySix = input.batterRuns === 6;

    // Delivery Result badge (e.g. FOUR, SIX, WICKET, DOT BALL, etc.)
    const deliveryResult =
      input.deliveryResult ||
      CommentaryGenerator.getDeliveryResult(
        input.batterRuns,
        input.extraType,
        extraRuns,
        input.isWicket,
        dismissal
      );

    // Score After Delivery (e.g. 174/3)
    const newTotalRuns = currentInnings.totalRuns + totalRuns;
    const newTotalWickets =
      currentInnings.totalWickets + (input.isWicket && dismissal?.type !== 'retired_hurt' ? 1 : 0);
    const scoreAfterDelivery = input.scoreAfterDelivery || `${newTotalRuns}/${newTotalWickets}`;

    // Commentary
    const isManualCommentary = !!input.isManualCommentary || !!input.commentaryText;
    const commentaryText =
      input.commentaryText ||
      this.generateCommentary(
        striker?.name || 'Striker',
        bowler?.name || 'Bowler',
        input.batterRuns,
        input.extraType,
        extraRuns,
        input.isWicket,
        dismissal,
        fielder?.name,
        input.deliveryType,
        input.shotType,
        input.shotDirection,
        input.fieldingAction
      );

    const newEvent: BallEvent = {
      id: `ball_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      matchId: match.id,
      inningsId: currentInnings.id,
      inningsNumber: match.currentInningsNumber,
      eventSequence,
      overNumber: currentOverNumber,
      deliveryNumber: Math.max(1, deliveryNumber),
      ballInOverCount,
      strikerId: input.strikerId,
      nonStrikerId: input.nonStrikerId,
      bowlerId: input.bowlerId,
      batterRuns: input.batterRuns,
      extraType: input.extraType,
      extraRuns,
      totalRuns,
      isLegalDelivery,
      isWicket: input.isWicket,
      dismissal,
      isBoundaryFour,
      isBoundarySix,
      commentaryText,
      deliveryResult,
      deliveryType: input.deliveryType,
      shotType: input.shotType,
      shotDirection: input.shotDirection,
      fieldingAction: input.fieldingAction,
      scoreAfterDelivery,
      isManualCommentary,
      isFreeHit,
      timestamp: Date.now(),
      revisionNumber: 1
    };

    // Calculate next striker and non-striker
    let nextStrikerId = input.strikerId;
    let nextNonStrikerId = input.nonStrikerId;

    // Physical runs that rotate strike (batter runs or bye/leg-bye extras)
    const physicalRuns =
      input.extraType === 'bye' || input.extraType === 'legBye'
        ? extraRuns
        : input.batterRuns;

    const runsRotateStrike = physicalRuns % 2 === 1;

    if (runsRotateStrike) {
      const temp = nextStrikerId;
      nextStrikerId = nextNonStrikerId;
      nextNonStrikerId = temp;
    }

    // Wicket handling: replace dismissed player with incoming batter
    if (input.isWicket && dismissal && incomingBatterId) {
      if (dismissal.dismissedPlayerId === input.strikerId) {
        // If they crossed during run-out before dismissal, nextStrikerId might have been nonStriker
        if (nextStrikerId === dismissal.dismissedPlayerId) {
          nextStrikerId = incomingBatterId;
        } else {
          nextNonStrikerId = incomingBatterId;
        }
      } else if (dismissal.dismissedPlayerId === input.nonStrikerId) {
        if (nextNonStrikerId === dismissal.dismissedPlayerId) {
          nextNonStrikerId = incomingBatterId;
        } else {
          nextStrikerId = incomingBatterId;
        }
      }
    }

    // Over completion:
    // If this ball was legal and completes the over (legalDeliveries + 1 is multiple of 6)
    const newLegalCount = currentInnings.legalDeliveries + (isLegalDelivery ? 1 : 0);
    const overCompleted = isLegalDelivery && newLegalCount % 6 === 0;

    let nextBowlerId = input.bowlerId;
    if (overCompleted) {
      // Batsmen cross at the end of the over
      const temp = nextStrikerId;
      nextStrikerId = nextNonStrikerId;
      nextNonStrikerId = temp;
      // Bowler must change for next over (flagged as null or awaiting selection)
      nextBowlerId = '';
    }

    // Add ball to match events
    const updatedBallEvents = [...match.ballEvents, newEvent];

    // Create an updated draft match and rebuild
    const draftMatch: Match = {
      ...match,
      ballEvents: updatedBallEvents
    };

    const rebuiltMatch = this.rebuildMatchState(draftMatch);

    // Apply next player positions to current innings
    if (rebuiltMatch.currentInningsNumber === 1 && rebuiltMatch.innings1) {
      rebuiltMatch.innings1.currentStrikerId = nextStrikerId;
      rebuiltMatch.innings1.currentNonStrikerId = nextNonStrikerId;
      rebuiltMatch.innings1.currentBowlerId = nextBowlerId || null;
    } else if (rebuiltMatch.currentInningsNumber === 2 && rebuiltMatch.innings2) {
      rebuiltMatch.innings2.currentStrikerId = nextStrikerId;
      rebuiltMatch.innings2.currentNonStrikerId = nextNonStrikerId;
      rebuiltMatch.innings2.currentBowlerId = nextBowlerId || null;
    }

    return {
      updatedMatch: rebuiltMatch,
      newEvent
    };
  }

  /**
   * Undo the last ball event
   */
  public static undoLastDelivery(match: Match): Match {
    if (match.ballEvents.length === 0) {
      return match;
    }

    const lastEvent = match.ballEvents[match.ballEvents.length - 1];
    const remainingEvents = match.ballEvents.slice(0, -1);

    const draftMatch: Match = {
      ...match,
      ballEvents: remainingEvents
    };

    const rebuilt = this.rebuildMatchState(draftMatch);

    // Restore players from the undone ball
    const targetInnings =
      lastEvent.inningsNumber === 1 ? rebuilt.innings1 : rebuilt.innings2;

    if (targetInnings) {
      targetInnings.currentStrikerId = lastEvent.strikerId;
      targetInnings.currentNonStrikerId = lastEvent.nonStrikerId;
      targetInnings.currentBowlerId = lastEvent.bowlerId;
    }

    return rebuilt;
  }

  /**
   * Edit an existing delivery in the event history and recalculate everything
   */
  public static editDelivery(
    match: Match,
    ballId: string,
    updates: Partial<BallEvent>
  ): Match {
    const eventIndex = match.ballEvents.findIndex((e) => e.id === ballId);
    if (eventIndex === -1) {
      throw new Error(`Ball event ${ballId} not found.`);
    }

    const updatedEvents = [...match.ballEvents];
    const existing = updatedEvents[eventIndex];

    const updatedEvent: BallEvent = {
      ...existing,
      ...updates,
      revisionNumber: (existing.revisionNumber || 1) + 1
    };

    // Recalculate total runs for updated event
    updatedEvent.totalRuns = updatedEvent.batterRuns + updatedEvent.extraRuns;
    updatedEvent.isLegalDelivery =
      updatedEvent.extraType !== 'wide' && updatedEvent.extraType !== 'noBall';
    updatedEvent.isBoundaryFour = updatedEvent.batterRuns === 4;
    updatedEvent.isBoundarySix = updatedEvent.batterRuns === 6;

    // Delivery Result
    updatedEvent.deliveryResult = CommentaryGenerator.getDeliveryResult(
      updatedEvent.batterRuns,
      updatedEvent.extraType,
      updatedEvent.extraRuns,
      updatedEvent.isWicket,
      updatedEvent.dismissal
    );

    // Commentary handling: preserve if manual, or regenerate if automatic
    if (updates.commentaryText !== undefined) {
      updatedEvent.commentaryText = updates.commentaryText;
      updatedEvent.isManualCommentary = true;
    } else if (!existing.isManualCommentary) {
      const allPlayers = [...match.teamA.players, ...match.teamB.players];
      const striker = allPlayers.find((p) => p.id === updatedEvent.strikerId);
      const bowler = allPlayers.find((p) => p.id === updatedEvent.bowlerId);
      const fielder = updatedEvent.dismissal?.fielderId
        ? allPlayers.find((p) => p.id === updatedEvent.dismissal?.fielderId)
        : undefined;

      updatedEvent.commentaryText = this.generateCommentary(
        striker?.name || 'Striker',
        bowler?.name || 'Bowler',
        updatedEvent.batterRuns,
        updatedEvent.extraType,
        updatedEvent.extraRuns,
        updatedEvent.isWicket,
        updatedEvent.dismissal,
        fielder?.name,
        updatedEvent.deliveryType,
        updatedEvent.shotType,
        updatedEvent.shotDirection,
        updatedEvent.fieldingAction
      );
    }

    updatedEvents[eventIndex] = updatedEvent;

    return this.rebuildMatchState({
      ...match,
      ballEvents: updatedEvents
    });
  }

  /**
   * Delete an incorrect ball
   */
  public static deleteDelivery(match: Match, ballId: string): Match {
    const updatedEvents = match.ballEvents.filter((e) => e.id !== ballId);
    return this.rebuildMatchState({
      ...match,
      ballEvents: updatedEvents
    });
  }

  /**
   * Manually swap the current striker and non-striker
   */
  public static swapStriker(match: Match): Match {
    const matchCopy = { ...match };
    const innings =
      matchCopy.currentInningsNumber === 1 ? matchCopy.innings1 : matchCopy.innings2;

    if (innings && innings.currentStrikerId && innings.currentNonStrikerId) {
      const temp = innings.currentStrikerId;
      innings.currentStrikerId = innings.currentNonStrikerId;
      innings.currentNonStrikerId = temp;
    }

    return matchCopy;
  }

  /**
   * Change current bowler
   */
  public static changeBowler(match: Match, bowlerId: string): Match {
    const matchCopy = { ...match };
    const innings =
      matchCopy.currentInningsNumber === 1 ? matchCopy.innings1 : matchCopy.innings2;

    if (innings) {
      innings.currentBowlerId = bowlerId;
    }

    return matchCopy;
  }

  /**
   * Start 2nd innings
   */
  public static startSecondInnings(
    match: Match,
    strikerId: string,
    nonStrikerId: string,
    bowlerId: string
  ): Match {
    if (match.currentInningsNumber === 2) {
      return match;
    }

    const tossWinnerBatting = match.tossDecision === 'bat';
    const inn1BattingTeam = (
      tossWinnerBatting
        ? match.tossWinnerId === match.teamA.id
        : match.tossWinnerId !== match.teamA.id
    )
      ? match.teamA
      : match.teamB;
    const inn2BattingTeam = inn1BattingTeam.id === match.teamA.id ? match.teamB : match.teamA;
    const inn2BowlingTeam = inn1BattingTeam;

    const initialInnings2 = InningsCalculator.calculateInningsState(
      'inn-2',
      match.id,
      2,
      inn2BattingTeam.id,
      inn2BowlingTeam.id,
      [],
      {},
      match.settings,
      match.innings1.totalRuns + 1,
      strikerId,
      nonStrikerId,
      bowlerId
    );

    const draftMatch: Match = {
      ...match,
      currentInningsNumber: 2,
      innings2: initialInnings2,
      status: 'live'
    };

    return this.rebuildMatchState(draftMatch);
  }
}
