export type MatchFormat = 'Limited overs' | 'Test';
export type MatchStatus = 'live' | 'completed';
export type ExtraType = 'none' | 'wide' | 'noBall' | 'bye' | 'legBye';
export type DismissalType = 'bowled' | 'caught' | 'lbw' | 'run_out' | 'stumped' | 'hit_wicket';

export interface Player {
  id: string;
  name: string;
  isCommon?: boolean;
}

export interface Team {
  id: string;
  name: string;
  players: Player[];
  createdAt: string;
}

export interface BallEvent {
  id: string;
  over: number;
  ball: number;
  strikerId: string;
  nonStrikerId: string;
  bowlerId: string;
  runs: number;
  extraType: ExtraType;
  extraRuns: number;
  isLegal: boolean;
  isWicket: boolean;
  dismissalType?: DismissalType;
  fielderId?: string;
  dismissedPlayerId?: string;
  timestamp: number;
}

export interface BatterStats {
  playerId: string;
  name: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  isOut: boolean;
  dismissalText?: string;
}

export interface BowlerStats {
  playerId: string;
  name: string;
  legalBalls: number;
  runsConceded: number;
  wickets: number;
  wides: number;
  noBalls: number;
}

export interface Innings {
  inningsNumber: 1 | 2;
  battingTeamId: string;
  bowlingTeamId: string;
  totalRuns: number;
  wickets: number;
  legalBalls: number;
  balls: BallEvent[];
  strikerId: string;
  nonStrikerId: string;
  bowlerId: string;
  isCompleted: boolean;
}

export interface Match {
  id: string;
  format: MatchFormat;
  overs: number;
  teamA: Team;
  teamB: Team;
  tossWinnerId: string;
  tossDecision: 'bat' | 'bowl';
  status: MatchStatus;
  currentInnings: 1 | 2;
  innings1: Innings;
  innings2?: Innings;
  winnerTeamId?: string;
  resultText?: string;
  tournamentId?: string;
  createdAt: string;
}

export interface TournamentFixture {
  id: string;
  teamAId: string;
  teamBId: string;
  matchId?: string;
  winnerId?: string;
  status: 'upcoming' | 'completed';
}

export interface Tournament {
  id: string;
  name: string;
  kind: 'Tournaments' | 'Series';
  format: MatchFormat;
  overs: number;
  teamIds: string[];
  fixtures: TournamentFixture[];
  createdAt: string;
}
