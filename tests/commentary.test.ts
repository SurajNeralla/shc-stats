import { CricketScoringEngine } from '../src/engine/cricketScoringEngine';
import { CommentaryGenerator } from '../src/engine/commentaryGenerator';
import { Match, Team, Player, BallEvent } from '../src/types/cricket';

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`❌ FAILED: ${message}`);
    throw new Error(`Assertion failed: ${message}`);
  }
  console.log(`✅ PASSED: ${message}`);
}

console.log('🎙️ Starting SKYHIGH CRICKET - CRICBUZZ COMMENTARY TEST SUITE...\n');

// Set up mock teams & match with 1 Joker
const p1_teamA: Player = { id: 'p1_A', name: 'Rohit Sharma', role: 'Batsman' };
const p2_teamA: Player = { id: 'p2_A', name: 'Virat Kohli', role: 'Batsman' };
const p3_teamB: Player = { id: 'p3_B', name: 'Jasprit Bumrah', role: 'Bowler' };
const p4_teamB: Player = { id: 'p4_B', name: 'Pat Cummins', role: 'Bowler' };

// Joker player
const jokerPlayer: Player = { id: 'joker_01', name: 'Suraj Kumar', role: 'All-rounder' };

const teamA: Team = {
  id: 'team_a',
  name: 'Skyhigh Strikers',
  shortName: 'SHS',
  primaryColor: '#10B981',
  players: [p1_teamA, p2_teamA, jokerPlayer]
};

const teamB: Team = {
  id: 'team_b',
  name: 'Thunder Titans',
  shortName: 'TT',
  primaryColor: '#3B82F6',
  players: [p3_teamB, p4_teamB, jokerPlayer]
};

let match: Match = {
  id: 'match_commentary_01',
  name: 'Cricbuzz Live Cup Final',
  venue: 'Eden Gardens, Kolkata',
  date: '2026-11-21',
  format: 'T20',
  type: 'Leather Ball',
  status: 'live',
  currentInningsNumber: 1,
  teamA,
  teamB,
  playingXI_A: [p1_teamA.id, p2_teamA.id, jokerPlayer.id],
  playingXI_B: [p3_teamB.id, p4_teamB.id, jokerPlayer.id],
  jokerPlayerIds: [jokerPlayer.id],
  tossWinnerId: teamA.id,
  tossDecision: 'bat',
  settings: {
    totalOvers: 20,
    wicketsPerInnings: 2,
    maxOversPerBowler: 4,
    wideRuns: 1,
    noBallRuns: 1,
    isFreeHitEnabled: true,
    dlsEnabled: false
  },
  ballEvents: [],
  innings1: {
    id: 'inn_1',
    matchId: 'match_commentary_01',
    inningsNumber: 1,
    battingTeamId: teamA.id,
    bowlingTeamId: teamB.id,
    totalRuns: 0,
    totalWickets: 0,
    legalDeliveries: 0,
    oversFormatted: '0.0',
    currentOverDeliveries: [],
    currentStrikerId: p1_teamA.id,
    currentNonStrikerId: jokerPlayer.id,
    currentBowlerId: p3_teamB.id,
    battingStats: {},
    bowlingStats: {},
    fallOfWickets: [],
    partnerships: [],
    currentPartnership: null,
    oversSummaries: [],
    extrasBreakdown: { wides: 0, noBalls: 0, byes: 0, legByes: 0, penalties: 0, total: 0 },
    isCompleted: false,
    isFreeHitActive: false
  }
};

// 1. Test Delivery Result Badges
console.log('--- Test 1: Delivery Result Badges ---');
assert(
  CommentaryGenerator.getDeliveryResult(0, 'none', 0, false) === 'DOT BALL',
  '0 runs off bat gives DOT BALL'
);
assert(
  CommentaryGenerator.getDeliveryResult(1, 'none', 0, false) === '1 RUN',
  '1 run off bat gives 1 RUN'
);
assert(
  CommentaryGenerator.getDeliveryResult(4, 'none', 0, false) === 'FOUR',
  '4 runs off bat gives FOUR'
);
assert(
  CommentaryGenerator.getDeliveryResult(6, 'none', 0, false) === 'SIX',
  '6 runs off bat gives SIX'
);
assert(
  CommentaryGenerator.getDeliveryResult(0, 'wide', 1, false) === 'WIDE',
  'Wide extra gives WIDE'
);
assert(
  CommentaryGenerator.getDeliveryResult(0, 'noBall', 1, false) === 'NO BALL',
  'No-ball gives NO BALL'
);
assert(
  CommentaryGenerator.getDeliveryResult(0, 'none', 0, true, {
    type: 'bowled',
    dismissedPlayerId: 'p1_A'
  }) === 'BOWLED',
  'Bowled wicket gives BOWLED'
);

// 2. Commentary Generation for All Scoring Outcomes (Without fake details)
console.log('\n--- Test 2: Standard Commentary Generation (Factual) ---');
const dotComm = CommentaryGenerator.generateBallCommentary({
  batterName: 'Rohit Sharma',
  bowlerName: 'Jasprit Bumrah',
  batterRuns: 0,
  extraType: 'none',
  extraRuns: 0,
  isWicket: false
});
assert(dotComm.includes('Rohit Sharma') || dotComm.includes('the batter'), 'Dot ball mentions batter');
assert(dotComm.includes('no run'), 'Dot ball correctly states no run');

const fourComm = CommentaryGenerator.generateBallCommentary({
  batterName: 'Rohit Sharma',
  bowlerName: 'Jasprit Bumrah',
  batterRuns: 4,
  extraType: 'none',
  extraRuns: 0,
  isWicket: false
});
assert(fourComm.startsWith('FOUR!'), 'Boundary four starts with FOUR!');
assert(fourComm.includes('boundary'), 'Mentions boundary');

const sixComm = CommentaryGenerator.generateBallCommentary({
  batterName: 'Rohit Sharma',
  bowlerName: 'Jasprit Bumrah',
  batterRuns: 6,
  extraType: 'none',
  extraRuns: 0,
  isWicket: false
});
assert(sixComm.startsWith('SIX!'), 'Boundary six starts with SIX!');

// 3. Optional Delivery Insights Weaving
console.log('\n--- Test 3: Optional Delivery & Shot Details Weaving ---');
const detailedFour = CommentaryGenerator.generateBallCommentary({
  batterName: 'Virat Kohli',
  bowlerName: 'Pat Cummins',
  batterRuns: 4,
  extraType: 'none',
  extraRuns: 0,
  isWicket: false,
  shotType: 'Drive',
  shotDirection: 'Cover',
  deliveryType: 'Full Length'
});
assert(detailedFour.includes('drive'), 'Weaves in Drive shot');
assert(detailedFour.includes('Cover'), 'Weaves in Cover direction');

const droppedComm = CommentaryGenerator.generateBallCommentary({
  batterName: 'Virat Kohli',
  bowlerName: 'Pat Cummins',
  batterRuns: 1,
  extraType: 'none',
  extraRuns: 0,
  isWicket: false,
  fieldingAction: 'Dropped Catch',
  fielderName: 'Bumrah',
  shotDirection: 'Point'
});
assert(droppedComm.includes('DROPPED!'), 'Mentions DROPPED! for dropped catch');
assert(droppedComm.includes('Bumrah'), 'Names fielder who dropped catch');
assert(droppedComm.includes('Point'), 'Names position where catch was dropped');

// 4. Dismissals Commentary
console.log('\n--- Test 4: Dismissal Commentary ---');
const bowledComm = CommentaryGenerator.generateBallCommentary({
  batterName: 'Rohit Sharma',
  bowlerName: 'Jasprit Bumrah',
  batterRuns: 0,
  extraType: 'none',
  extraRuns: 0,
  isWicket: true,
  dismissal: { type: 'bowled', dismissedPlayerId: 'p1_A', bowlerId: 'p3_B' }
});
assert(bowledComm.includes('Bowled'), 'Mentions Bowled');
assert(bowledComm.includes('Bumrah'), 'Mentions bowler Bumrah');

const caughtComm = CommentaryGenerator.generateBallCommentary({
  batterName: 'Rohit Sharma',
  bowlerName: 'Jasprit Bumrah',
  batterRuns: 0,
  extraType: 'none',
  extraRuns: 0,
  isWicket: true,
  dismissal: { type: 'caught', dismissedPlayerId: 'p1_A', bowlerId: 'p3_B', fielderId: 'p4_B' },
  fielderName: 'Pat Cummins'
});
assert(caughtComm.includes('Caught'), 'Mentions Caught');
assert(caughtComm.includes('Pat Cummins'), 'Mentions fielder Cummins');

const runOutComm = CommentaryGenerator.generateBallCommentary({
  batterName: 'Rohit Sharma',
  bowlerName: 'Jasprit Bumrah',
  batterRuns: 0,
  extraType: 'none',
  extraRuns: 0,
  isWicket: true,
  dismissal: { type: 'run_out', dismissedPlayerId: 'p1_A', fielderId: 'p4_B' },
  fielderName: 'Pat Cummins',
  shotDirection: 'Mid-off'
});
assert(runOutComm.includes('Run out!'), 'Mentions Run out');
assert(runOutComm.includes('Direct hit') || runOutComm.includes('throw'), 'Mentions fielding action');

// 5. Automatic Recording & Progressive Score Tracking
console.log('\n--- Test 5: Automatic Recording with Progressive Score ---');
// Ball 1: Rohit scores 4
match = CricketScoringEngine.recordDelivery(match, {
  strikerId: p1_teamA.id,
  nonStrikerId: jokerPlayer.id,
  bowlerId: p3_teamB.id,
  batterRuns: 4,
  extraType: 'none',
  isWicket: false
}).updatedMatch;

let lastBall = match.ballEvents[match.ballEvents.length - 1];
assert(lastBall.scoreAfterDelivery === '4/0', 'Ball 1 score after delivery is 4/0');
assert(lastBall.deliveryResult === 'FOUR', 'Ball 1 result badge is FOUR');
assert(!!lastBall.commentaryText, 'Ball 1 has automatic commentary');

// Ball 2: Wide ball (does not count as legal ball for over completion)
match = CricketScoringEngine.recordDelivery(match, {
  strikerId: p1_teamA.id,
  nonStrikerId: jokerPlayer.id,
  bowlerId: p3_teamB.id,
  batterRuns: 0,
  extraType: 'wide',
  extraRuns: 1,
  isWicket: false
}).updatedMatch;

lastBall = match.ballEvents[match.ballEvents.length - 1];
assert(lastBall.scoreAfterDelivery === '5/0', 'Ball 2 score after wide is 5/0');
assert(lastBall.deliveryResult === 'WIDE', 'Ball 2 result badge is WIDE');
assert(!lastBall.isLegalDelivery, 'Wide is NOT legal delivery');
assert(match.innings1.legalDeliveries === 1, 'Innings legal deliveries is still 1');

// Ball 3 to 7: Complete the over (6 legal balls)
for (let i = 2; i <= 6; i++) {
  match = CricketScoringEngine.recordDelivery(match, {
    strikerId: p1_teamA.id,
    nonStrikerId: jokerPlayer.id,
    bowlerId: p3_teamB.id,
    batterRuns: 1,
    extraType: 'none',
    isWicket: false
  }).updatedMatch;
}

assert(match.innings1.legalDeliveries === 6, 'Over completed with 6 legal deliveries');
assert(match.innings1.oversSummaries.length === 1, 'Over summary was generated for Over 1');

const over1 = match.innings1.oversSummaries[0];
assert(over1.runs === 10, 'Over 1 total runs is 10 (4 + 1wd + 5*1)');
assert(over1.balls.length === 7, 'Over 1 contains 7 total deliveries (1 wide + 6 legal)');
assert(!!over1.summaryText, 'Over 1 has summary commentary');
assert(over1.overSequence?.includes('1wd'), 'Over sequence includes wide 1wd');

// 6. Manual Commentary Editing
console.log('\n--- Test 6: Scorer Manual Commentary Editing ---');
const ball1Id = match.ballEvents[0].id;
match = CricketScoringEngine.editDelivery(match, ball1Id, {
  commentaryText: 'CLASSIC COVER DRIVE! Rohit Sharma leans into a gorgeous cover drive for four!'
});

assert(
  match.ballEvents[0].commentaryText ===
    'CLASSIC COVER DRIVE! Rohit Sharma leans into a gorgeous cover drive for four!',
  'Ball 1 commentary updated manually by scorer'
);
assert(match.ballEvents[0].isManualCommentary === true, 'Ball 1 marked as manual commentary');

// 7. Undo Operation Updates Commentary Feed & Scores Deterministically
console.log('\n--- Test 7: Undo Operation Updates Commentary & Recalculates Deterministically ---');
const preUndoCount = match.ballEvents.length;
const preUndoRuns = match.innings1.totalRuns;
const lastBallRuns = match.ballEvents[match.ballEvents.length - 1].totalRuns;

match = CricketScoringEngine.undoLastDelivery(match);

assert(match.ballEvents.length === preUndoCount - 1, 'Undo removed last ball from commentary feed');
assert(
  match.innings1.totalRuns === preUndoRuns - lastBallRuns,
  'Undo recalculated team score accurately'
);

// 8. Joker Player in Commentary
console.log('\n--- Test 8: Joker Player Representation in Commentary ---');
match = CricketScoringEngine.recordDelivery(match, {
  strikerId: jokerPlayer.id, // Joker on strike for Team A
  nonStrikerId: p1_teamA.id,
  bowlerId: p4_teamB.id,
  batterRuns: 6,
  extraType: 'none',
  isWicket: false
}).updatedMatch;

const jokerBall = match.ballEvents[match.ballEvents.length - 1];
assert(jokerBall.commentaryText?.includes('Suraj Kumar'), 'Joker name included in commentary text');
assert(
  match.jokerPlayerIds?.includes(jokerBall.strikerId) === true,
  'Joker striker is identified so JokerBadge renders in commentary feed'
);

console.log('\n🎉 ALL 8 CRICBUZZ COMMENTARY TEST MODULES PASSED FLAWLESSLY!');
