import {
  BallEvent,
  DeliveryLength,
  DismissalInfo,
  ExtraType,
  FieldingAction,
  OverSummary,
  ShotDirection,
  ShotType
} from '../types/cricket';

export interface CommentaryGenerationOptions {
  batterName: string;
  bowlerName: string;
  batterRuns: number;
  extraType: ExtraType;
  extraRuns: number;
  isWicket: boolean;
  dismissal?: DismissalInfo;
  fielderName?: string;
  deliveryType?: DeliveryLength;
  shotType?: ShotType;
  shotDirection?: ShotDirection;
  fieldingAction?: FieldingAction;
}

export class CommentaryGenerator {
  /**
   * Determine the Cricbuzz-style delivery result badge
   */
  public static getDeliveryResult(
    batterRuns: number,
    extraType: ExtraType,
    extraRuns: number,
    isWicket: boolean,
    dismissal?: DismissalInfo
  ): string {
    if (isWicket) {
      if (dismissal?.type === 'run_out') return 'RUN OUT';
      if (dismissal?.type === 'stumped') return 'STUMPED';
      if (dismissal?.type === 'bowled') return 'BOWLED';
      if (dismissal?.type === 'lbw') return 'LBW';
      if (dismissal?.type === 'caught' || dismissal?.type === 'caught_and_bowled') return 'CAUGHT';
      return 'WICKET';
    }

    if (batterRuns === 6) return 'SIX';
    if (batterRuns === 4) return 'FOUR';

    if (extraType === 'wide') {
      return extraRuns > 1 ? `WIDE + ${extraRuns - 1}` : 'WIDE';
    }
    if (extraType === 'noBall') {
      return batterRuns > 0 ? `NO BALL + ${batterRuns}` : 'NO BALL';
    }
    if (extraType === 'bye') {
      return extraRuns > 1 ? `${extraRuns} BYES` : 'BYE';
    }
    if (extraType === 'legBye') {
      return extraRuns > 1 ? `${extraRuns} LEG BYES` : 'LEG BYE';
    }

    if (batterRuns === 0) return 'DOT BALL';
    if (batterRuns === 1) return '1 RUN';
    if (batterRuns === 2) return '2 RUNS';
    if (batterRuns === 3) return '3 RUNS';

    return `${batterRuns} RUNS`;
  }

  /**
   * Generates realistic, Cricbuzz-style ball-by-ball commentary.
   * If optional fields (shot, delivery, direction, fielding) are provided, weaves them in.
   * Otherwise uses factual outcome templates without inventing unentered details.
   */
  public static generateBallCommentary(opts: CommentaryGenerationOptions): string {
    const {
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
    } = opts;

    // 1. WICKET DISMISSALS
    if (isWicket && dismissal) {
      const fielder = fielderName || 'the fielder';
      const dirText = shotDirection ? ` at ${shotDirection}` : '';
      const delivText = deliveryType ? ` on a ${deliveryType.toLowerCase()}` : '';

      switch (dismissal.type) {
        case 'bowled':
          if (deliveryType === 'Yorker') {
            return `OUT! Bowled him! Searing yorker from ${bowlerName} crashes right into the base of the stumps! ${batterName} is completely undone.`;
          }
          return `WICKET! Bowled! ${bowlerName} breaches the defense and rattles the timber! Crucial breakthrough for the bowling side as ${batterName} departs.`;

        case 'caught':
          if (shotType && shotDirection) {
            return `WICKET! Caught! ${batterName} attempts a ${shotType.toLowerCase()}${delivText}, but slices it straight to ${fielder}${dirText}! Great catch.`;
          }
          return `WICKET! Caught! ${batterName} mistimes the delivery in the air, and ${fielder} makes no mistake taking a comfortable catch!`;

        case 'caught_and_bowled':
          return `WICKET! Caught and bowled! Sensationally held! ${bowlerName} reacts in a flash to take a stunning reflex catch off their own bowling to remove ${batterName}!`;

        case 'lbw':
          return `WICKET! Trapped LBW! ${bowlerName} strikes on the pads with a huge shout, and the umpire raises the finger! Plumb in front, ${batterName} has to walk back.`;

        case 'run_out':
          if (fielderName && shotDirection) {
            return `WICKET! Run out! Direct hit from ${fielderName} from ${shotDirection}! ${batterName} was scrambling hard but caught agonizingly short of the crease!`;
          }
          return `WICKET! Run out! Sharp throw from ${fielder} catches ${batterName} short of the crease! Huge mix-up between the batters.`;

        case 'stumped':
          return `WICKET! Stumped! ${batterName} danced down the pitch, beaten by the dip and turn from ${bowlerName}, and the wicketkeeper whips off the bails in a flash!`;

        case 'hit_wicket':
          return `WICKET! Hit wicket! Disastrous! ${batterName} loses footing while playing the shot and dislodges the bails!`;

        case 'retired_hurt':
          return `${batterName} is walking off the ground, retired hurt. We wish them a swift recovery.`;

        case 'retired_out':
          return `${batterName} retires out strategically to bring in the next batter.`;

        default:
          return `WICKET! ${batterName} is dismissed (${dismissal.type.replace(/_/g, ' ')}) off the bowling of ${bowlerName}.`;
      }
    }

    // 2. EXTRAS
    if (extraType === 'wide') {
      const extraDesc = extraRuns > 1 ? ` and they run ${extraRuns - 1} extra run${extraRuns > 2 ? 's' : ''}` : '';
      return `Wide ball! ${bowlerName} slips this down the leg/off side, well past the tramline${extraDesc}. One extra run to the total.`;
    }

    if (extraType === 'noBall') {
      const batRunDesc =
        batterRuns > 0 ? ` and ${batterName} capitalizes with ${batterRuns} run${batterRuns > 1 ? 's' : ''}!` : '!';
      return `No-ball called! Overstepping by ${bowlerName}${batRunDesc} Free Hit signaled by the umpire!`;
    }

    if (extraType === 'bye') {
      return `Sneaks past! Good delivery from ${bowlerName} that beats the bat and the wicketkeeper, allowing the batters to scamper through for ${extraRuns} bye${extraRuns > 1 ? 's' : ''}.`;
    }

    if (extraType === 'legBye') {
      return `Deflected off the pads into the leg side. The batters sprint across to steal ${extraRuns} leg bye${extraRuns > 1 ? 's' : ''}.`;
    }

    // 3. SPECIAL FIELDING ACTIONS (DROPPED CATCH / MISFIELD)
    if (fieldingAction === 'Dropped Catch') {
      const fielder = fielderName || 'the fielder';
      const loc = shotDirection ? ` at ${shotDirection}` : '';
      return `DROPPED! High drama! A huge chance put down by ${fielder}${loc}! ${batterName} gets a massive life.`;
    }

    if (fieldingAction === 'Misfield' && batterRuns > 0) {
      const fielder = fielderName || 'the fielder';
      const loc = shotDirection ? ` at ${shotDirection}` : '';
      return `Misfield by ${fielder}${loc} allows ${batterName} to squeeze out ${batterRuns} run${batterRuns > 1 ? 's' : ''}!`;
    }

    // 4. BOUNDARIES & RUNS WITH OPTIONAL SHOT DETAILS
    const shotText = shotType ? ` with a well-timed ${shotType.toLowerCase()}` : '';
    const dirText = shotDirection ? ` through ${shotDirection}` : '';
    const delivText = deliveryType ? ` against the ${deliveryType.toLowerCase()}` : '';

    if (batterRuns === 6) {
      if (shotType && shotDirection) {
        return `SIX! In the slot and punished! ${batterName} plays a magnificent ${shotType.toLowerCase()} over ${shotDirection}! That has flown deep into the stands for a maximum!`;
      }
      return `SIX! High, handsome and all the way! ${batterName} launches this delivery over the boundary rope for maximum!`;
    }

    if (batterRuns === 4) {
      if (shotType && shotDirection) {
        return `FOUR! Cracking shot! ${batterName} executes a sweet ${shotType.toLowerCase()}${dirText}! Races across the turf to beat the rope!`;
      }
      if (shotDirection) {
        return `FOUR! ${batterName} finds the gap through ${shotDirection} and sends the ball racing away to the boundary!`;
      }
      return `FOUR! ${batterName} drives the delivery cleanly and finds the boundary! Four runs added to the total.`;
    }

    if (batterRuns === 0) {
      if (deliveryType) {
        return `Good ${deliveryType.toLowerCase()} from ${bowlerName}. ${batterName} defends solidly, no run scored.`;
      }
      return `Good delivery from ${bowlerName}. ${batterName} defends the ball and no run is scored.`;
    }

    if (batterRuns === 1) {
      if (shotDirection) {
        return `${batterName} works the ball towards ${shotDirection} and rotates the strike with a quick single.`;
      }
      return `${batterName} rotates the strike with a sensible single into the gap.`;
    }

    if (batterRuns === 2) {
      if (shotDirection) {
        return `Tucked away nicely through ${shotDirection} by ${batterName}. Great communication as they push hard and come back for a comfortable couple.`;
      }
      return `Neatly worked into the deep. Good running between the wickets gets them two runs.`;
    }

    if (batterRuns === 3) {
      return `Superb placement by ${batterName}! The ball slows down before the rope, and excellent running between the wickets produces three runs.`;
    }

    return `${batterName} scores ${batterRuns} runs off the bowling of ${bowlerName}${shotText}${dirText}.`;
  }

  /**
   * Generates a Cricbuzz-style Over Summary string
   */
  public static generateOverSummary(
    overNumber: number,
    runs: number,
    wickets: number,
    bowlerName: string,
    sequence: string[],
    cumulativeRuns: number,
    cumulativeWickets: number
  ): string {
    const seqStr = sequence.length > 0 ? sequence.join(', ') : '-';
    let commentaryPhrase = '';

    if (wickets >= 2) {
      commentaryPhrase = `A game-changing over from ${bowlerName}, striking twice to put the batting side under heavy pressure!`;
    } else if (wickets === 1 && runs <= 4) {
      commentaryPhrase = `Brilliant over from ${bowlerName}! Tight bowling rewarded with a crucial breakthrough.`;
    } else if (runs >= 16) {
      commentaryPhrase = `Massive over for the batting side! ${runs} runs plundered as the momentum swings firmly.`;
    } else if (runs >= 10) {
      commentaryPhrase = `Productive over for the batters, accumulating ${runs} runs off ${bowlerName}.`;
    } else if (runs === 0) {
      commentaryPhrase = `MAIDEN OVER! Impeccable lines from ${bowlerName}! Not a single run conceded.`;
    } else if (runs <= 3) {
      commentaryPhrase = `Tidy over from ${bowlerName}, giving away just ${runs} run${runs === 1 ? '' : 's'}.`;
    } else {
      commentaryPhrase = `${runs} runs conceded by ${bowlerName} in this over.`;
    }

    return `End of Over ${overNumber + 1}: ${runs} run${runs === 1 ? '' : 's'}, ${wickets} wicket${wickets === 1 ? '' : 's'}. Bowler: ${bowlerName} [${seqStr}]. Total: ${cumulativeRuns}/${cumulativeWickets}. ${commentaryPhrase}`;
  }

  /**
   * Converts a ball event into its short ball sequence token (e.g. "1", "4", "6", "W", "1wd", "1nb")
   */
  public static formatBallToken(ball: BallEvent): string {
    if (ball.isWicket) {
      if (ball.batterRuns > 0) return `W+${ball.batterRuns}`;
      return 'W';
    }
    if (ball.extraType === 'wide') {
      return ball.extraRuns > 1 ? `${ball.extraRuns}wd` : '1wd';
    }
    if (ball.extraType === 'noBall') {
      return ball.batterRuns > 0 ? `${ball.batterRuns + 1}nb` : '1nb';
    }
    if (ball.extraType === 'bye') {
      return `${ball.extraRuns}b`;
    }
    if (ball.extraType === 'legBye') {
      return `${ball.extraRuns}lb`;
    }
    return ball.batterRuns.toString();
  }
}
