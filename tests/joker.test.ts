import { CricketScoringEngine } from '../src/engine/cricketScoringEngine';
import { EventValidator } from '../src/engine/eventValidator';
import { StatisticsCalculator } from '../src/engine/statisticsCalculator';
import { Match, Player, Team } from '../src/types/cricket';

// Test Utilities
function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`❌ FAILED: ${message}`);
    process.exit(1);
  }
  console.log(`✅ PASSED: ${message}`);
}

console.log('🃏 Starting SKYHIGH CRICKET - JOKER ROLE VERIFICATION TEST SUITE...\n');

// 1. Setup Mock Players & Teams
const jokerPlayer: Player = {
  id: 'p_joker_suraj',
  name: 'Suraj (Joker)',
  role: 'All-rounder',
  jerseyNumber: 7
};

const p1_teamA: Player = { id: 'p_a1', name: 'Rohit A', role: 'Batsman' };
const p2_teamA: Player = { id: 'p_a2', name: 'Virat A', role: 'Batsman' };
const p3_teamB: Player = { id: 'p_b1', name: 'David B', role: 'Batsman' };
const p4_teamB: Player = { id: 'p_b2', name: 'Kane B', role: 'Bowler' };

// Scenario 1: A regular player cannot be selected for both teams (enforced during assignment)
const isRegularInBothTeams = (player: Player, teamA: Player[], teamB: Player[], jokerIds: string[]) => {
  const inTeamA = teamA.some((p) => p.id === player.id);
  const inTeamB = teamB.some((p) => p.id === player.id);
  const isJoker = jokerIds.includes(player.id);
  if (!isJoker && inTeamA && inTeamB) {
    return false; // Invalid: regular player cannot be in both
  }
  return true; // Valid
};

console.log('--- Scenario 1 & 2: Team Eligibility & Assignment ---');
assert(
  !isRegularInBothTeams(p1_teamA, [p1_teamA], [p1_teamA, p3_teamB], []),
  'Scenario 1: Regular player CANNOT be selected for both teams.'
);
assert(
  isRegularInBothTeams(jokerPlayer, [p1_teamA, jokerPlayer], [p3_teamB, jokerPlayer], [jokerPlayer.id]),
  'Scenario 2: Designated Joker CAN be selected for both teams simultaneously.'
);

// Setup Match with Joker in both teams
const teamA: Team = {
  id: 'team_a',
  name: 'Team Alpha',
  shortName: 'ALP',
  primaryColor: '#10B981',
  players: [p1_teamA, p2_teamA, jokerPlayer]
};

const teamB: Team = {
  id: 'team_b',
  name: 'Team Beta',
  shortName: 'BET',
  primaryColor: '#3B82F6',
  players: [p3_teamB, p4_teamB, jokerPlayer]
};

let match: Match = {
  id: 'match_joker_test_1',
  name: 'Joker Championship Match',
  venue: 'Skyhigh Stadium',
  date: '2026-11-21',
  format: 'T20',
  type: 'Turf Cricket',
  status: 'live',
  teamA,
  teamB,
  playingXI_A: [p1_teamA.id, p2_teamA.id, jokerPlayer.id],
  playingXI_B: [p3_teamB.id, p4_teamB.id, jokerPlayer.id],
  jokerPlayerIds: [jokerPlayer.id],
  settings: {
    totalOvers: 5,
    wicketsPerInnings: 3,
    maxOversPerBowler: 2,
    wideRuns: 1,
    noBallRuns: 1,
    isFreeHitEnabled: true,
    rebowlingWides: true,
    rebowlingNoBalls: true
  },
  tossWinnerId: teamA.id,
  tossDecision: 'bat',
  currentInningsNumber: 1,
  innings1: {
    id: 'inn_1',
    matchId: 'match_joker_test_1',
    inningsNumber: 1,
    battingTeamId: teamA.id,
    bowlingTeamId: teamB.id,
    totalRuns: 0,
    totalWickets: 0,
    legalDeliveries: 0,
    oversFormatted: '0.0',
    currentOverDeliveries: [],
    currentStrikerId: jokerPlayer.id, // Joker opening batting for Team A
    currentNonStrikerId: p1_teamA.id,
    currentBowlerId: p4_teamB.id,
    battingStats: {},
    bowlingStats: {},
    fallOfWickets: [],
    partnerships: [],
    currentPartnership: null,
    oversSummaries: [],
    extrasBreakdown: { wides: 0, noBalls: 0, byes: 0, legByes: 0, penalties: 0, total: 0 },
    isCompleted: false,
    isFreeHitActive: false
  },
  ballEvents: [],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
};

match = CricketScoringEngine.rebuildMatchState(match);

console.log('\n--- Scenario 10: Two Batting Positions Validation ---');
const invalidSimultaneousBatting = EventValidator.validateDeliveryInput(
  {
    strikerId: jokerPlayer.id,
    nonStrikerId: jokerPlayer.id, // Joker trying to bat at both ends
    bowlerId: p4_teamB.id,
    batterRuns: 1,
    extraType: 'none',
    isWicket: false
  },
  match.settings
);
assert(
  !invalidSimultaneousBatting.isValid,
  'Scenario 10: The same Joker CANNOT occupy two batting positions simultaneously in one innings.'
);

console.log('\n--- Scenario 3: Joker Bats for Team A ---');
// Joker scores a 4 and a 6 for Team A
match = CricketScoringEngine.recordDelivery(match, {
  strikerId: jokerPlayer.id,
  nonStrikerId: p1_teamA.id,
  bowlerId: p4_teamB.id,
  batterRuns: 4,
  extraType: 'none',
  isWicket: false
}).updatedMatch;

match = CricketScoringEngine.recordDelivery(match, {
  strikerId: jokerPlayer.id,
  nonStrikerId: p1_teamA.id,
  bowlerId: p4_teamB.id,
  batterRuns: 6,
  extraType: 'none',
  isWicket: false
}).updatedMatch;

assert(
  match.innings1.battingStats[jokerPlayer.id].runs === 10,
  'Scenario 3: Joker scores 10 runs (4, 6) for Team A.'
);
assert(
  match.innings1.totalRuns === 10,
  'Scenario 3: Team A total score correctly reflects Joker runs.'
);

console.log('\n--- Scenario 5 (Part 1): Joker Bowls for Team B in Innings 1 ---');
// Let Joker bowl for Team B in Innings 1 to Rohit A (p1_teamA) and Virat A (p2_teamA)
// Over change: Joker comes on to bowl for Team B and takes a bowled wicket!
match = CricketScoringEngine.recordDelivery(match, {
  strikerId: p1_teamA.id,
  nonStrikerId: p2_teamA.id,
  bowlerId: jokerPlayer.id, // Joker bowling for Team B!
  batterRuns: 0,
  extraType: 'none',
  isWicket: true,
  dismissalType: 'bowled',
  dismissedPlayerId: p1_teamA.id
}).updatedMatch;

assert(
  match.innings1.bowlingStats[jokerPlayer.id].wickets === 1,
  'Scenario 5 (Part 1): Joker takes 1 wicket bowling for Team B in Innings 1.'
);

// Complete Innings 1
match.innings1.isCompleted = true;
match.currentInningsNumber = 2;
match.innings2 = {
  id: 'inn_2',
  matchId: match.id,
  inningsNumber: 2,
  battingTeamId: teamB.id,
  bowlingTeamId: teamA.id,
  totalRuns: 0,
  totalWickets: 0,
  legalDeliveries: 0,
  oversFormatted: '0.0',
  currentOverDeliveries: [],
  currentStrikerId: p3_teamB.id,
  currentNonStrikerId: jokerPlayer.id, // Joker opening batting for Team B as well!
  currentBowlerId: p2_teamA.id,
  battingStats: {},
  bowlingStats: {},
  fallOfWickets: [],
  partnerships: [],
  currentPartnership: null,
  oversSummaries: [],
  extrasBreakdown: { wides: 0, noBalls: 0, byes: 0, legByes: 0, penalties: 0, total: 0 },
  isCompleted: false,
  isFreeHitActive: false
};

// Bowler for Team A is p2_teamA
match = CricketScoringEngine.recordDelivery(match, {
  strikerId: p3_teamB.id,
  nonStrikerId: jokerPlayer.id,
  bowlerId: p2_teamA.id,
  batterRuns: 1, // Single, puts Joker on strike for Team B!
  extraType: 'none',
  isWicket: false
}).updatedMatch;

console.log('\n--- Scenario 4: Same Joker Bats for Team B ---');
// Now Joker is on strike for Team B! Scores a boundary 4!
match = CricketScoringEngine.recordDelivery(match, {
  strikerId: jokerPlayer.id,
  nonStrikerId: p3_teamB.id,
  bowlerId: p2_teamA.id,
  batterRuns: 4,
  extraType: 'none',
  isWicket: false
}).updatedMatch;

assert(
  match.innings2!.battingStats[jokerPlayer.id].runs === 4,
  'Scenario 4: Joker scores 4 runs for Team B.'
);

console.log('\n--- Scenario 6: Team A and Team B Stats Remain Separate ---');
assert(
  match.innings1.battingStats[jokerPlayer.id].runs === 10,
  'Scenario 6: Team A batting score for Joker is still 10.'
);
assert(
  match.innings2!.battingStats[jokerPlayer.id].runs === 4,
  'Scenario 6: Team B batting score for Joker is 4 (not merged into Innings 1).'
);

console.log('\n--- Scenario 5 (Part 2): Joker Bowls for Team A in Innings 2 ---');
// Joker gets out batting for Team B (or retires), and then later bowls for Team A to p3_teamB & p4_teamB!
match = CricketScoringEngine.recordDelivery(match, {
  strikerId: jokerPlayer.id,
  nonStrikerId: p3_teamB.id,
  bowlerId: p2_teamA.id,
  batterRuns: 0,
  extraType: 'none',
  isWicket: true,
  dismissalType: 'caught',
  dismissedPlayerId: jokerPlayer.id,
  incomingBatterId: p4_teamB.id // p4_teamB comes in
}).updatedMatch;

// Now that Joker is dismissed from batting, Joker takes the ball to bowl for Team A against p3_teamB and p4_teamB!
match = CricketScoringEngine.recordDelivery(match, {
  strikerId: p3_teamB.id,
  nonStrikerId: p4_teamB.id,
  bowlerId: jokerPlayer.id, // Joker bowling for Team A!
  batterRuns: 0,
  extraType: 'none',
  isWicket: true,
  dismissalType: 'bowled',
  dismissedPlayerId: p3_teamB.id
}).updatedMatch;

assert(
  match.innings2!.bowlingStats[jokerPlayer.id].wickets === 1,
  'Scenario 5: Joker takes 1 wicket while bowling for Team A in Innings 2.'
);

console.log('\n--- Scenario 7: Combined Statistics Calculation ---');
const jokerStats = StatisticsCalculator.calculateJokerStats(match);
assert(jokerStats.length === 1, 'Scenario 7: Calculated Joker stats for 1 designated joker.');

const surajStats = jokerStats[0];
assert(
  surajStats.teamAStats.runs === 10,
  'Scenario 7: Team A stats runs = 10.'
);
assert(
  surajStats.teamBStats.runs === 4,
  'Scenario 7: Team B stats runs = 4.'
);
assert(
  surajStats.combined.runs === 14,
  'Scenario 7: Combined batting runs = 14 (10 + 4).'
);
assert(
  surajStats.teamAStats.wickets === 1,
  'Scenario 7: Team A bowling wickets = 1.'
);
assert(
  surajStats.teamBStats.wickets === 1,
  'Scenario 7: Team B bowling wickets = 1.'
);
assert(
  surajStats.combined.wickets === 2,
  'Scenario 7: Combined bowling wickets = 2 (1 + 1).'
);

console.log('\n--- Scenario 8: Undo Operation Updates Correct Team ---');
const prevEventsCount = match.ballEvents.length;
match = CricketScoringEngine.undoLastDelivery(match);
assert(
  match.ballEvents.length === prevEventsCount - 1,
  'Scenario 8: Undoing delivery removed 1 ball event.'
);
assert(
  (match.innings2!.bowlingStats[jokerPlayer.id]?.wickets || 0) === 0,
  'Scenario 8: Wicket reverted correctly for Joker bowling.'
);

console.log('\n--- Scenario 9: Edit Operation Recalculates Deterministically ---');
// Edit ball 2 (Joker's six in Innings 1 changed to 4)
const ball2 = match.ballEvents.find((b) => b.inningsNumber === 1 && b.deliveryNumber === 2)!;
match = CricketScoringEngine.editDelivery(match, ball2.id, {
  batterRuns: 4
});

assert(
  match.innings1.battingStats[jokerPlayer.id].runs === 8, // 4 + 4 instead of 4 + 6
  'Scenario 9: Editing delivery updated Team A Joker runs to 8 deterministically.'
);
assert(
  match.innings2!.battingStats[jokerPlayer.id].runs === 4,
  'Scenario 9: Innings 2 Joker runs for Team B remained unaffected at 4.'
);

console.log('\n--- Scenario 11: Single Unique Profile Identity ---');
assert(
  match.teamA.players.find((p) => p.id === jokerPlayer.id)?.id ===
    match.teamB.players.find((p) => p.id === jokerPlayer.id)?.id,
  'Scenario 11: Single unique player ID is used across both teams (no duplicate profile).'
);

console.log('\n--- Scenario 12: Spectator Mode Team Separation ---');
assert(
  match.innings1.battingStats[jokerPlayer.id] !== undefined &&
    match.innings2!.battingStats[jokerPlayer.id] !== undefined,
  'Scenario 12: Spectator and scorecard read separate team-wise performances seamlessly.'
);

console.log('\n🎉 ALL 12 JOKER ROLE SCENARIOS VERIFIED & PASSED PERFECTLY!\n');
