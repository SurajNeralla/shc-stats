export type MatchFormat = 'T10' | 'T20' | 'ODI' | 'Test' | 'Custom';
export type MatchType = 'Tennis Ball' | 'Leather Ball' | 'Gully Cricket' | 'Box Cricket' | 'Turf Cricket';
export type MatchStatus = 'upcoming' | 'live' | 'completed' | 'abandoned';
export type TossDecision = 'bat' | 'bowl';

export type PlayerRole = 'Batsman' | 'Bowler' | 'All-rounder' | 'Wicketkeeper';

export interface PlayerCareerStats {
  matches: number;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  highest: number;
  wickets: number;
  runsConceded: number;
  legalBalls: number;
}

export interface Player {
  id: string;
  name: string;
  shortName?: string;
  avatarUrl?: string;
  jerseyNumber?: number;
  role: PlayerRole;
  battingStyle?: 'Right-hand bat' | 'Left-hand bat';
  bowlingStyle?: 'Right-arm fast' | 'Right-arm spin' | 'Left-arm fast' | 'Left-arm spin';
  teamId?: string;
  customStats?: Partial<PlayerCareerStats>;
  createdAt?: string;
}

export interface Team {
  id: string;
  name: string;
  shortName: string;
  logoUrl?: string;
  primaryColor: string;
  secondaryColor?: string;
  captainId?: string;
  wicketkeeperId?: string;
  players: Player[];
  createdAt?: string;
}

export type ExtraType = 'none' | 'wide' | 'noBall' | 'bye' | 'legBye' | 'penalty';

export type DismissalType =
  | 'bowled'
  | 'caught'
  | 'caught_and_bowled'
  | 'lbw'
  | 'run_out'
  | 'stumped'
  | 'hit_wicket'
  | 'retired_hurt'
  | 'retired_out'
  | 'obstructing_the_field'
  | 'timed_out';

export type DeliveryLength =
  | 'Yorker'
  | 'Full Toss'
  | 'Good Length'
  | 'Short Ball'
  | 'Bouncer'
  | 'Full Length'
  | 'Other';

export type ShotType =
  | 'Drive'
  | 'Pull'
  | 'Cut'
  | 'Sweep'
  | 'Flick'
  | 'Defensive'
  | 'Lofted Shot'
  | 'Other';

export type ShotDirection =
  | 'Cover'
  | 'Point'
  | 'Mid-off'
  | 'Mid-on'
  | 'Midwicket'
  | 'Square Leg'
  | 'Fine Leg'
  | 'Third Man'
  | 'Other';

export type FieldingAction =
  | 'Stopped'
  | 'Misfield'
  | 'Dropped Catch'
  | 'Direct Hit'
  | 'Boundary';

export interface DismissalInfo {
  type: DismissalType;
  dismissedPlayerId: string;
  fielderId?: string;
  bowlerId?: string;
  description?: string;
}

export interface BallEvent {
  id: string;
  matchId: string;
  inningsId: string;
  inningsNumber: 1 | 2;
  eventSequence: number;
  overNumber: number;
  deliveryNumber: number;
  ballInOverCount: number;
  strikerId: string;
  nonStrikerId: string;
  bowlerId: string;
  batterRuns: number;
  extraType: ExtraType;
  extraRuns: number;
  totalRuns: number;
  isLegalDelivery: boolean;
  isWicket: boolean;
  dismissal?: DismissalInfo;
  isBoundaryFour: boolean;
  isBoundarySix: boolean;
  commentaryText?: string;
  deliveryResult?: string;
  deliveryType?: DeliveryLength;
  shotType?: ShotType;
  shotDirection?: ShotDirection;
  fieldingAction?: FieldingAction;
  scoreAfterDelivery?: string;
  isManualCommentary?: boolean;
  isFreeHit: boolean;
  timestamp: number;
  revisionNumber?: number;
}

export interface BatterInningsStats {
  playerId: string;
  playerName: string;
  runs: number;
  ballsFaced: number;
  fours: number;
  sixes: number;
  strikeRate: number;
  isOut: boolean;
  dismissal?: DismissalInfo;
  battingPosition: number;
  isOnStrike?: boolean;
}

export interface BowlerInningsStats {
  playerId: string;
  playerName: string;
  overs: string;
  completedOvers: number;
  legalBallsBowled: number;
  maidens: number;
  runsConceded: number;
  wickets: number;
  economy: number;
  wides: number;
  noBalls: number;
  dots: number;
  foursConceded: number;
  sixesConceded: number;
}

export interface FallOfWicket {
  wicketNumber: number;
  teamRuns: number;
  overs: string;
  dismissedPlayerId: string;
  dismissedPlayerName: string;
  partnershipRuns: number;
  partnershipBalls: number;
}

export interface Partnership {
  batter1Id: string;
  batter1Name: string;
  batter1Runs: number;
  batter1Balls: number;
  batter2Id: string;
  batter2Name: string;
  batter2Runs: number;
  batter2Balls: number;
  totalRuns: number;
  totalBalls: number;
  isCurrent: boolean;
}

export interface OverSummary {
  overNumber: number;
  bowlerId: string;
  bowlerName: string;
  runs: number;
  wickets: number;
  balls: BallEvent[];
  cumulativeRuns: number;
  cumulativeWickets: number;
  runRate: number;
  summaryText?: string;
  overSequence?: string[];
}

export interface InningsState {
  id: string;
  matchId: string;
  inningsNumber: 1 | 2;
  battingTeamId: string;
  bowlingTeamId: string;
  totalRuns: number;
  totalWickets: number;
  legalDeliveries: number;
  oversFormatted: string;
  currentOverDeliveries: BallEvent[];
  currentStrikerId: string | null;
  currentNonStrikerId: string | null;
  currentBowlerId: string | null;
  battingStats: Record<string, BatterInningsStats>;
  bowlingStats: Record<string, BowlerInningsStats>;
  fallOfWickets: FallOfWicket[];
  partnerships: Partnership[];
  currentPartnership: Partnership | null;
  oversSummaries: OverSummary[];
  extrasBreakdown: {
    wides: number;
    noBalls: number;
    byes: number;
    legByes: number;
    penalties: number;
    total: number;
  };
  isCompleted: boolean;
  isDeclared?: boolean;
  completionReason?: string;
  isFreeHitActive: boolean;
}

export interface MatchSettings {
  totalOvers: number;
  wicketsPerInnings: number;
  maxOversPerBowler: number;
  powerplayOvers?: number;
  wideRuns: number;
  noBallRuns: number;
  isFreeHitEnabled: boolean;
  rebowlingWides: boolean;
  rebowlingNoBalls: boolean;
}

export interface MatchResult {
  isCompleted: boolean;
  winnerTeamId?: string;
  winnerTeamName?: string;
  margin?: string;
  summary: string;
  manOfTheMatchPlayerId?: string;
}

export interface Match {
  id: string;
  name: string;
  tournamentName?: string;
  venue: string;
  date: string;
  format: MatchFormat;
  type: MatchType;
  status: MatchStatus;
  teamA: Team;
  teamB: Team;
  playingXI_A: string[];
  playingXI_B: string[];
  jokerPlayerIds?: string[]; // IDs of players permitted to play for both teams
  settings: MatchSettings;
  tossWinnerId: string;
  tossDecision: TossDecision;
  currentInningsNumber: 1 | 2;
  innings1: InningsState;
  innings2?: InningsState;
  ballEvents: BallEvent[];
  result?: MatchResult;
  createdAt: string;
  updatedAt: string;
}

export interface JokerTeamPerformance {
  teamId: string;
  teamName: string;
  runs: number;
  ballsFaced: number;
  fours: number;
  sixes: number;
  strikeRate: number;
  isOut: boolean;
  dismissalText?: string;
  overs: string;
  legalBallsBowled: number;
  maidens: number;
  runsConceded: number;
  wickets: number;
  economy: number;
  bestBowlingFigures: string;
}

export interface JokerCombinedPerformance {
  playerId: string;
  playerName: string;
  teamAStats: JokerTeamPerformance;
  teamBStats: JokerTeamPerformance;
  combined: {
    runs: number;
    ballsFaced: number;
    fours: number;
    sixes: number;
    strikeRate: number;
    overs: string;
    legalBallsBowled: number;
    maidens: number;
    runsConceded: number;
    wickets: number;
    economy: number;
    bestBowlingFigures: string;
  };
}

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  role: 'admin' | 'creator' | 'scorer' | 'spectator';
  avatarUrl?: string;
}

