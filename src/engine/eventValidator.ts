import {
  BallEvent,
  DeliveryLength,
  DismissalType,
  ExtraType,
  FieldingAction,
  MatchSettings,
  ShotDirection,
  ShotType
} from '../types/cricket';

export interface DeliveryInput {
  batterRuns: number;
  extraType: ExtraType;
  extraRuns?: number;
  isWicket: boolean;
  dismissalType?: DismissalType;
  dismissedPlayerId?: string;
  fielderId?: string;
  strikerId: string;
  nonStrikerId: string;
  bowlerId: string;
  commentaryText?: string;
  deliveryType?: DeliveryLength;
  shotType?: ShotType;
  shotDirection?: ShotDirection;
  fieldingAction?: FieldingAction;
  scoreAfterDelivery?: string;
  deliveryResult?: string;
  isManualCommentary?: boolean;
}

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

export class EventValidator {
  public static validateDeliveryInput(
    input: DeliveryInput,
    settings: MatchSettings,
    isFreeHit: boolean = false
  ): ValidationResult {
    const errors: string[] = [];

    // Batter runs check
    if (input.batterRuns < 0 || input.batterRuns > 6) {
      errors.push('Batter runs must be between 0 and 6.');
    }

    // Players check
    if (!input.strikerId || !input.nonStrikerId || !input.bowlerId) {
      errors.push('Striker, Non-striker and Bowler must all be assigned.');
    }

    if (input.strikerId === input.nonStrikerId) {
      errors.push('Striker and Non-striker cannot be the same player.');
    }

    if (input.bowlerId === input.strikerId || input.bowlerId === input.nonStrikerId) {
      errors.push('Bowler cannot be actively batting on strike or non-strike.');
    }

    // Wicket validations
    if (input.isWicket) {
      if (!input.dismissalType) {
        errors.push('Dismissal type is required when a wicket falls.');
      }

      if (!input.dismissedPlayerId) {
        errors.push('Dismissed player must be specified.');
      } else if (
        input.dismissedPlayerId !== input.strikerId &&
        input.dismissedPlayerId !== input.nonStrikerId
      ) {
        errors.push('Dismissed player must be either the current striker or non-striker.');
      }

      // Free Hit restrictions
      if (isFreeHit && input.dismissalType) {
        const allowedOnFreeHit: DismissalType[] = [
          'run_out',
          'retired_hurt',
          'retired_out',
          'obstructing_the_field'
        ];
        if (!allowedOnFreeHit.includes(input.dismissalType)) {
          errors.push(
            `A batter cannot be out '${input.dismissalType}' on a Free Hit (only Run Out / Obstructing / Retired allowed).`
          );
        }
      }

      // Wide ball dismissal restrictions
      if (input.extraType === 'wide' && input.dismissalType) {
        const allowedOnWide: DismissalType[] = [
          'stumped',
          'run_out',
          'hit_wicket',
          'retired_hurt',
          'retired_out',
          'obstructing_the_field'
        ];
        if (!allowedOnWide.includes(input.dismissalType)) {
          errors.push(`Cannot be dismissed as '${input.dismissalType}' on a Wide ball.`);
        }
      }
    }

    // Extra type logic
    if (input.extraType === 'bye' || input.extraType === 'legBye') {
      if (input.batterRuns > 0) {
        errors.push('Batter runs must be 0 for Byes and Leg Byes. Runs taken are extra runs.');
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }
}

