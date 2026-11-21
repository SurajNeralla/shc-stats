import React, { useState } from 'react';
import { Match, ExtraType, DismissalType, BallEvent } from '../../types/cricket';
import { useCricket } from '../../context/CricketContext';
import { WicketModal } from './WicketModal';
import { EditBallModal } from './EditBallModal';
import { DLSModal } from './DLSModal';
import { MatchPosterModal } from '../posters/MatchPosterModal';
import { JokerBadge } from '../common/JokerBadge';
import { CommentaryEditorModal } from '../commentary/CommentaryEditorModal';
import {
  Flame,
  CloudRain,
  Sparkles,
  ArrowRight,
  RotateCcw,
  ArrowLeftRight,
  Edit,
  UserCheck,
  Trophy,
  RotateCw
} from 'lucide-react';

interface LiveBoardProps {
  match: Match;
  isReadOnly?: boolean;
}

export const LiveBoard: React.FC<LiveBoardProps> = ({ match, isReadOnly = false }) => {
  const {
    recordBall,
    undoBall,
    editBall,
    deleteBall,
    swapStriker,
    changeBowler,
    endMatch,
    startSecondInnings,
    applyDLSTarget
  } = useCricket();

  const [isWicketModalOpen, setIsWicketModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDLSModalOpen, setIsDLSModalOpen] = useState(false);
  const [isPosterModalOpen, setIsPosterModalOpen] = useState(false);
  const [showBowlerSelect, setShowBowlerSelect] = useState(false);
  const [showStartInn2Modal, setShowStartInn2Modal] = useState(false);
  const [showEndMatchConfirm, setShowEndMatchConfirm] = useState(false);
  const [commentaryEditingBall, setCommentaryEditingBall] = useState<BallEvent | null>(null);

  // 3-second Over Complete Popup State
  const [overCompletePopup, setOverCompletePopup] = useState<{
    overNumber: number;
    runsInOver: number;
    wicketsInOver: number;
    bowlerName: string;
  } | null>(null);
  const [overCountdown, setOverCountdown] = useState<number>(3);

  // Batsman Out Popup State
  const [batsmanOutPopup, setBatsmanOutPopup] = useState<{
    batterName: string;
    runs: number;
    ballsFaced: number;
    fours: number;
    sixes: number;
    strikeRate: string;
    dismissalDesc: string;
    bowlerName: string;
    incomingBatterName?: string;
  } | null>(null);
  const [batsmanOutCountdown, setBatsmanOutCountdown] = useState<number>(3);

  // Quick extras selection state
  const [selectedExtra, setSelectedExtra] = useState<ExtraType>('none');
  const [extraRunsVal, setExtraRunsVal] = useState<number>(1);

  // Toast feedback state
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (val: string) => {
    setToastMessage(val);
    setTimeout(() => {
      setToastMessage(null);
    }, 1500);
  };

  // Countdown timer for 3-second Over Complete Popup
  React.useEffect(() => {
    if (!overCompletePopup) return;
    if (overCountdown > 0) {
      const t = setTimeout(() => setOverCountdown((c) => c - 1), 1000);
      return () => clearTimeout(t);
    } else {
      setOverCompletePopup(null);
      setShowBowlerSelect(true);
    }
  }, [overCompletePopup, overCountdown]);

  // Countdown timer for 3-second Batsman Out Popup
  React.useEffect(() => {
    if (!batsmanOutPopup) return;
    if (batsmanOutCountdown > 0) {
      const t = setTimeout(() => setBatsmanOutCountdown((c) => c - 1), 1000);
      return () => clearTimeout(t);
    } else {
      setBatsmanOutPopup(null);
    }
  }, [batsmanOutPopup, batsmanOutCountdown]);

  // Current active innings
  const innings =
    match.currentInningsNumber === 1 ? match.innings1 : match.innings2 || match.innings1;

  const battingTeam = innings.battingTeamId === match.teamA.id ? match.teamA : match.teamB;
  const bowlingTeam = innings.battingTeamId === match.teamA.id ? match.teamB : match.teamA;

  // Active players
  const striker = battingTeam.players.find((p) => p.id === innings.currentStrikerId);
  const nonStriker = battingTeam.players.find((p) => p.id === innings.currentNonStrikerId);
  const bowler = bowlingTeam.players.find((p) => p.id === innings.currentBowlerId);

  // Player stats
  const strikerStats = striker ? innings.battingStats[striker.id] : undefined;
  const nonStrikerStats = nonStriker ? innings.battingStats[nonStriker.id] : undefined;
  const bowlerStats = bowler ? innings.bowlingStats[bowler.id] : undefined;

  // Run rates & target
  const crr =
    innings.legalDeliveries > 0
      ? ((innings.totalRuns / innings.legalDeliveries) * 6).toFixed(2)
      : '0.00';

  const isSecondInnings = match.currentInningsNumber === 2;
  const target = match.innings1.totalRuns + 1;
  const remainingRuns = Math.max(0, target - innings.totalRuns);
  const totalBallsAllowed = match.settings.totalOvers * 6;
  const remainingBalls = Math.max(0, totalBallsAllowed - innings.legalDeliveries);
  const rrr =
    remainingBalls > 0 && remainingRuns > 0
      ? ((remainingRuns / remainingBalls) * 6).toFixed(2)
      : '0.00';

  // Target progress percentage
  const targetPercentage = isSecondInnings
    ? Math.min(100, Math.max(0, Math.round((innings.totalRuns / target) * 1000) / 10))
    : Math.min(100, Math.round((innings.legalDeliveries / totalBallsAllowed) * 100));

  // Current Partnership
  const partnershipRuns =
    innings.currentPartnership?.totalRuns ??
    ((strikerStats?.runs || 0) + (nonStrikerStats?.runs || 0));
  const partnershipBalls =
    innings.currentPartnership?.totalBalls ??
    ((strikerStats?.ballsFaced || 0) + (nonStrikerStats?.ballsFaced || 0));

  // Current Over Info
  const currentOverNum = Math.floor(innings.legalDeliveries / 6) + 1;
  const currentOverDeliveries = innings.currentOverDeliveries || [];
  const currentOverRuns = currentOverDeliveries.reduce((sum, b) => sum + (b.totalRuns || 0), 0);

  // Available batters who haven't batted yet
  const availableBatters = battingTeam.players.filter((p) => {
    const s = innings.battingStats[p.id];
    return !s && p.id !== striker?.id && p.id !== nonStriker?.id;
  });

  // Handle standard run buttons (0..6)
  const handleScoreRun = (runs: number) => {
    if (!striker || !nonStriker || !bowler) {
      if (!bowler) {
        setShowBowlerSelect(true);
        return;
      }
      alert('Please ensure striker, non-striker and bowler are active.');
      return;
    }

    let extraLabel = '';
    if (selectedExtra !== 'none') {
      extraLabel = selectedExtra === 'wide' ? 'WD' : selectedExtra === 'noBall' ? 'NB' : selectedExtra === 'bye' ? 'B' : 'LB';
      showToast(`${extraLabel} + ${runs} Run${runs === 1 ? '' : 's'}`);
    } else {
      showToast(runs === 0 ? 'Dot Ball' : runs === 4 ? 'FOUR!' : runs === 6 ? 'SIX!' : `${runs} Run${runs === 1 ? '' : 's'}`);
    }

    // Check if delivery finishes the over
    const isLegal = selectedExtra !== 'wide' && selectedExtra !== 'noBall';
    if (isLegal && (innings.legalDeliveries + 1) % 6 === 0 && (innings.legalDeliveries + 1) < totalBallsAllowed) {
      const overNum = Math.floor(innings.legalDeliveries / 6) + 1;
      const overRuns = currentOverRuns + (selectedExtra === 'none' ? runs : extraRunsVal + runs);
      setOverCompletePopup({
        overNumber: overNum,
        runsInOver: overRuns,
        wicketsInOver: currentOverDeliveries.filter((b) => b.isWicket).length,
        bowlerName: bowler.name
      });
      setOverCountdown(3);
    }

    recordBall({
      strikerId: striker.id,
      nonStrikerId: nonStriker.id,
      bowlerId: bowler.id,
      batterRuns: selectedExtra === 'bye' || selectedExtra === 'legBye' ? 0 : runs,
      extraType: selectedExtra,
      extraRuns:
        selectedExtra !== 'none'
          ? selectedExtra === 'bye' || selectedExtra === 'legBye'
            ? runs
            : extraRunsVal
          : 0,
      isWicket: false
    });

    setSelectedExtra('none');
    setExtraRunsVal(1);
  };

  // Direct No-Ball + runs scoring (NB, NB+1, NB+2, NB+3, NB+4, NB+5, NB+6)
  const handleScoreNoBallWithRuns = (nbRuns: number) => {
    if (!striker || !nonStriker || !bowler) {
      if (!bowler) setShowBowlerSelect(true);
      else alert('Please ensure striker, non-striker and bowler are active.');
      return;
    }

    const nbExtra = match.settings.noBallRuns || 1;
    showToast(`NB + ${nbRuns} RUN${nbRuns === 1 ? '' : 'S'} (FREE HIT!)`);

    recordBall({
      strikerId: striker.id,
      nonStrikerId: nonStriker.id,
      bowlerId: bowler.id,
      batterRuns: nbRuns,
      extraType: 'noBall',
      extraRuns: nbExtra,
      isWicket: false
    });

    setSelectedExtra('none');
  };

  // Manual Change Over
  const handleChangeOverManual = () => {
    if (confirm('Complete this over manually and swap ends for the next over?')) {
      swapStriker();
      const overNum = Math.floor(innings.legalDeliveries / 6) + 1;
      setOverCompletePopup({
        overNumber: overNum,
        runsInOver: currentOverRuns,
        wicketsInOver: currentOverDeliveries.filter((b) => b.isWicket).length,
        bowlerName: bowler ? bowler.name : 'Bowler'
      });
      setOverCountdown(3);
      showToast('Over Ended • Select Next Bowler');
    }
  };

  // Handle wicket confirmation from modal
  const handleWicketSubmit = (data: {
    dismissalType: DismissalType;
    dismissedPlayerId: string;
    fielderId?: string;
    incomingBatterId?: string;
  }) => {
    if (!striker || !nonStriker || !bowler) return;

    const dismissedBatter = battingTeam.players.find((p) => p.id === data.dismissedPlayerId);
    const dismissedStats = dismissedBatter ? innings.battingStats[dismissedBatter.id] : undefined;

    setBatsmanOutPopup({
      batterName: dismissedBatter?.name || 'Batsman',
      runs: dismissedStats?.runs || 0,
      ballsFaced: dismissedStats?.ballsFaced || 0,
      fours: dismissedStats?.fours || 0,
      sixes: dismissedStats?.sixes || 0,
      strikeRate: dismissedStats?.ballsFaced
        ? ((dismissedStats.runs / dismissedStats.ballsFaced) * 100).toFixed(1)
        : '0.0',
      dismissalDesc: data.dismissalType.replace(/_/g, ' ').toUpperCase(),
      bowlerName: bowler.name,
      incomingBatterName: data.incomingBatterId
        ? battingTeam.players.find((p) => p.id === data.incomingBatterId)?.name
        : undefined
    });
    setBatsmanOutCountdown(3);

    // Over completion check if legal dismissal
    const isLegal = data.dismissalType !== 'run_out' && selectedExtra === 'none';
    if (isLegal && (innings.legalDeliveries + 1) % 6 === 0 && (innings.legalDeliveries + 1) < totalBallsAllowed) {
      setTimeout(() => {
        const overNum = Math.floor(innings.legalDeliveries / 6) + 1;
        setOverCompletePopup({
          overNumber: overNum,
          runsInOver: currentOverRuns,
          wicketsInOver: currentOverDeliveries.filter((b) => b.isWicket).length + 1,
          bowlerName: bowler.name
        });
        setOverCountdown(3);
      }, 3200);
    }

    showToast('WICKET!');

    recordBall(
      {
        strikerId: striker.id,
        nonStrikerId: nonStriker.id,
        bowlerId: bowler.id,
        batterRuns: 0,
        extraType: selectedExtra,
        extraRuns: selectedExtra !== 'none' ? extraRunsVal : 0,
        isWicket: true,
        dismissalType: data.dismissalType,
        dismissedPlayerId: data.dismissedPlayerId,
        fielderId: data.fielderId
      },
      data.incomingBatterId
    );

    setSelectedExtra('none');
  };

  // Player names map
  const playerNames: Record<string, string> = {};
  for (const p of [...match.teamA.players, ...match.teamB.players]) {
    playerNames[p.id] = p.name;
  }

  // Next Innings 2 setup state
  const [inn2StrikerId, setInn2StrikerId] = useState(bowlingTeam.players[0]?.id || '');
  const [inn2NonStrikerId, setInn2NonStrikerId] = useState(bowlingTeam.players[1]?.id || '');
  const [inn2BowlerId, setInn2BowlerId] = useState(battingTeam.players[0]?.id || '');

  // Render over ball item
  const renderOverBall = (ball: BallEvent | null, idx: number) => {
    const ballNumStr = `${currentOverNum - 1}.${idx + 1}`;
    if (!ball) {
      return (
        <div
          key={`empty-${idx}`}
          className="flex flex-col items-center justify-center py-3 px-2 rounded-xl bg-surface-subtle/40 border border-border-custom/40 opacity-40 select-none"
        >
          <span className="font-mono text-[10px] text-text-subtle">{ballNumStr}</span>
          <span className="font-mono text-base font-bold text-text-subtle my-0.5">•</span>
          <span className="text-[10px] text-text-subtle">Empty</span>
        </div>
      );
    }

    if (ball.isWicket) {
      return (
        <div
          key={ball.id || idx}
          className="flex flex-col items-center justify-center py-3 px-2 rounded-xl bg-primary text-white shadow-md shadow-primary/30 select-none"
        >
          <span className="font-mono text-[10px] text-white/80 font-bold">
            {ball.overNumber}.{ball.deliveryNumber}
          </span>
          <span className="font-mono text-base font-black my-0.5">W</span>
          <span className="text-[10px] uppercase font-bold text-white/90">Wicket</span>
        </div>
      );
    }

    if (ball.batterRuns === 4 || ball.isBoundaryFour) {
      return (
        <div
          key={ball.id || idx}
          className="flex flex-col items-center justify-center py-3 px-2 rounded-xl bg-surface-elevated border border-border-light text-white select-none"
        >
          <span className="font-mono text-[10px] text-text-muted">
            {ball.overNumber}.{ball.deliveryNumber}
          </span>
          <span className="font-mono text-base font-bold text-white my-0.5">4</span>
          <span className="text-[10px] text-text-muted">Four</span>
        </div>
      );
    }

    if (ball.batterRuns === 6 || ball.isBoundarySix) {
      return (
        <div
          key={ball.id || idx}
          className="flex flex-col items-center justify-center py-3 px-2 rounded-xl bg-surface-elevated border border-border-light text-white select-none shadow-[0_0_12px_rgba(225,29,72,0.25)]"
        >
          <span className="font-mono text-[10px] text-text-muted">
            {ball.overNumber}.{ball.deliveryNumber}
          </span>
          <span className="font-mono text-base font-bold text-white my-0.5">6</span>
          <span className="text-[10px] text-text-muted">Six</span>
        </div>
      );
    }

    let valStr = String(ball.batterRuns);
    let desc = ball.batterRuns === 0 ? 'Dot' : ball.batterRuns === 1 ? 'Single' : ball.batterRuns === 2 ? 'Two' : `${ball.batterRuns} Runs`;

    if (ball.extraType === 'wide') {
      valStr = ball.extraRuns > 1 ? `Wd+${ball.extraRuns - 1}` : 'Wd';
      desc = 'Wide';
    } else if (ball.extraType === 'noBall') {
      valStr = ball.batterRuns > 0 ? `Nb+${ball.batterRuns}` : 'Nb';
      desc = 'No Ball';
    } else if (ball.extraType === 'bye') {
      valStr = `${ball.extraRuns}B`;
      desc = 'Bye';
    } else if (ball.extraType === 'legBye') {
      valStr = `${ball.extraRuns}LB`;
      desc = 'Leg Bye';
    }

    return (
      <div
        key={ball.id || idx}
        className="flex flex-col items-center justify-center py-3 px-2 rounded-xl bg-surface-subtle border border-border-custom select-none"
      >
        <span className="font-mono text-[10px] text-text-subtle">
          {ball.overNumber}.{ball.deliveryNumber}
        </span>
        <span className="font-mono text-base font-bold text-text my-0.5">
          {ball.batterRuns === 0 && ball.extraType === 'none' ? '•' : valStr}
        </span>
        <span className="text-[10px] text-text-subtle">{desc}</span>
      </div>
    );
  };

  return (
    <div className="space-y-8">
      {/* Free Hit Banner */}
      {innings.isFreeHitActive && (
        <div className="p-3 rounded-xl bg-primary/20 border border-primary/50 flex items-center justify-between px-4 text-primary animate-pulse">
          <div className="flex items-center gap-2">
            <Flame className="w-5 h-5 text-primary" />
            <span className="font-extrabold text-xs tracking-wider uppercase">
              Free Hit Active! Batter cannot be dismissed bowled, caught or LBW!
            </span>
          </div>
        </div>
      )}

      {/* Match Result Banner (if complete) */}
      {match.result?.isCompleted && (
        <div className="p-4 rounded-2xl bg-surface-card border border-primary/40 text-white text-sm font-bold flex items-center justify-between shadow-xl">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-5 h-5 text-primary" />
            <span>{match.result.summary}</span>
          </div>
          <span className="px-2.5 py-1 rounded bg-primary text-white text-xs uppercase font-mono font-bold">
            Match Concluded
          </span>
        </div>
      )}

      {/* 1. SPACIOUS CORE SCOREBOARD HERO */}
      <section className="bg-surface-card border border-border-custom rounded-2xl p-7 lg:p-8 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-border-custom">
          {/* Team Title & Main Digits */}
          <div>
            <div className="flex items-center gap-2.5 mb-2">
              <span className="w-2.5 h-2.5 rounded-sm bg-primary" />
              <span className="font-display text-lg tracking-wider font-bold text-text uppercase">
                {battingTeam.name}
              </span>
              <span className="text-xs text-text-subtle uppercase font-mono px-2 py-0.5 rounded bg-surface-elevated">
                {isSecondInnings ? `Chasing ${target}` : `Innings ${match.currentInningsNumber}`}
              </span>

              {/* Poster & DLS & End Match Quick Actions */}
              <div className="flex items-center gap-1.5 ml-2">
                <button
                  onClick={() => setIsPosterModalOpen(true)}
                  className="px-2.5 py-0.5 rounded-md bg-surface-elevated hover:bg-border-custom text-text-muted hover:text-white text-[11px] font-mono transition-colors flex items-center gap-1"
                  title="Generate Social Media Poster"
                >
                  <Sparkles className="w-3 h-3 text-primary" />
                  <span>Poster</span>
                </button>

                {!isReadOnly && (
                  <button
                    onClick={() => setIsDLSModalOpen(true)}
                    className="px-2.5 py-0.5 rounded-md bg-surface-elevated hover:bg-border-custom text-text-muted hover:text-white text-[11px] font-mono transition-colors flex items-center gap-1"
                    title="Rain Interruption / DLS Target Reviser"
                  >
                    <CloudRain className="w-3 h-3 text-text-muted" />
                    <span>DLS</span>
                  </button>
                )}

                {!isReadOnly && !match.result?.isCompleted && (
                  <button
                    onClick={() => setShowEndMatchConfirm(true)}
                    className="px-2.5 py-0.5 rounded-md bg-primary/20 hover:bg-primary border border-primary/40 text-white text-[11px] font-mono transition-colors flex items-center gap-1 font-bold"
                    title="End match early based on current score"
                  >
                    <Trophy className="w-3 h-3 text-amber-400" />
                    <span>End Match</span>
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-baseline gap-3">
              <span className="font-display text-6xl lg:text-7xl font-bold tracking-tight text-white">
                {innings.totalRuns}
              </span>
              <span className="font-display text-4xl lg:text-5xl font-light text-text-subtle">
                / {innings.totalWickets}
              </span>
              <span className="font-mono text-xl lg:text-2xl text-text-muted font-medium ml-3">
                {innings.oversFormatted} <span className="text-sm font-normal text-text-subtle">OV</span>
              </span>
            </div>
          </div>

          {/* Target Equation & Run Rates */}
          <div className="flex flex-col lg:items-end justify-center gap-3">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary/10 border border-primary/25">
              <span className="w-1.5 h-1.5 rounded-full bg-primary animate-ping" />
              <span className="text-sm font-medium text-white">
                {isSecondInnings ? (
                  remainingRuns > 0 ? (
                    <>
                      {battingTeam.name} need{' '}
                      <strong className="text-primary font-bold font-mono text-base">
                        {remainingRuns} runs
                      </strong>{' '}
                      from{' '}
                      <strong className="text-primary font-bold font-mono text-base">
                        {remainingBalls} balls
                      </strong>
                    </>
                  ) : (
                    <strong className="text-primary font-bold">Target Achieved!</strong>
                  )
                ) : (
                  <>
                    Projected:{' '}
                    <strong className="text-primary font-bold font-mono text-base">
                      {Math.round(Number(crr) * match.settings.totalOvers) || innings.totalRuns} runs
                    </strong>{' '}
                    (CRR: {crr})
                  </>
                )}
              </span>
            </div>

            <div className="flex items-center gap-6 font-mono text-xs">
              {isSecondInnings && (
                <>
                  <div>
                    <span className="text-text-muted">REQUIRED RR:</span>
                    <span className="text-text font-bold ml-1.5">{rrr}</span>
                  </div>
                  <span className="text-border-custom">•</span>
                </>
              )}
              <div>
                <span className="text-text-muted">CURRENT RR:</span>
                <span className="text-text font-bold ml-1.5">{crr}</span>
              </div>
              <span className="text-border-custom">•</span>
              <div>
                <span className="text-text-muted">
                  {isSecondInnings ? 'TARGET:' : 'MAX OVERS:'}
                </span>
                <span className="text-text font-bold ml-1.5">
                  {isSecondInnings ? target : match.settings.totalOvers}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Clean Progress Line to Victory */}
        <div className="pt-5 flex flex-col gap-2">
          <div className="flex justify-between items-center text-xs font-mono text-text-muted">
            <span>
              {isSecondInnings
                ? `PROGRESS: ${innings.totalRuns} / ${target} RUNS`
                : `OVER PROGRESS: ${innings.oversFormatted} / ${match.settings.totalOvers} OVERS`}
            </span>
            <span className="text-primary font-semibold">
              {targetPercentage}% {isSecondInnings ? 'TARGET COMPLETED' : 'INNINGS COMPLETED'}
            </span>
          </div>
          <div className="w-full h-2 bg-surface-elevated rounded-full overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all duration-300"
              style={{ width: `${targetPercentage}%` }}
            />
          </div>
        </div>
      </section>

      {/* 2. WORKSPACE GRID: BATTERS/BOWLER/OVER (LEFT) & SCORING COCKPIT (RIGHT) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* ================= LEFT COLUMN: MATCH STATE (7 COLS) ================= */}
        <div className="lg:col-span-7 space-y-6">
          {/* Current Batters at Crease */}
          <div className="bg-surface-card border border-border-custom rounded-2xl overflow-hidden shadow-xl">
            <div className="px-6 py-4 border-b border-border-custom flex items-center justify-between">
              <span className="font-display text-xs uppercase tracking-wider font-bold text-text-muted">
                Batters at Crease
              </span>
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono text-text-muted">
                  Partnership:{' '}
                  <span className="text-text font-semibold">
                    {partnershipRuns} ({partnershipBalls})
                  </span>
                </span>
                {!isReadOnly && (
                  <button
                    onClick={swapStriker}
                    className="p-1 rounded bg-surface-elevated hover:bg-border-custom text-text-muted hover:text-white transition-colors"
                    title="Swap Strike"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5 text-primary" />
                  </button>
                )}
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="text-[11px] font-mono uppercase text-text-subtle border-b border-border-custom/50 bg-surface-subtle/50">
                    <th className="py-3 px-6">Batter</th>
                    <th className="py-3 px-4 text-right">R</th>
                    <th className="py-3 px-4 text-right">B</th>
                    <th className="py-3 px-4 text-right">4s</th>
                    <th className="py-3 px-4 text-right">6s</th>
                    <th className="py-3 px-6 text-right">SR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-custom/40 font-mono text-sm">
                  {/* Striker */}
                  <tr className="hover:bg-surface-elevated/40 transition-colors">
                    <td className="py-3.5 px-6 font-sans flex items-center gap-2.5 font-medium text-text">
                      <span className="w-2 h-2 rounded-full bg-primary shadow-sm shadow-primary shrink-0" />
                      <span className="truncate max-w-[150px]">
                        {striker ? striker.name : 'Striker'}
                      </span>
                      {striker && match.jokerPlayerIds?.includes(striker.id) && (
                        <JokerBadge size="xs" />
                      )}
                      <span className="text-[10px] text-primary font-mono uppercase px-1.5 py-0.5 rounded bg-primary/10 shrink-0">
                        STRIKE
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-white text-base">
                      {strikerStats ? strikerStats.runs : 0}
                    </td>
                    <td className="py-3.5 px-4 text-right text-text-muted">
                      {strikerStats ? strikerStats.ballsFaced : 0}
                    </td>
                    <td className="py-3.5 px-4 text-right text-text-muted">
                      {strikerStats ? strikerStats.fours : 0}
                    </td>
                    <td className="py-3.5 px-4 text-right text-text-muted">
                      {strikerStats ? strikerStats.sixes : 0}
                    </td>
                    <td className="py-3.5 px-6 text-right font-medium text-text">
                      {strikerStats ? strikerStats.strikeRate : '0.0'}
                    </td>
                  </tr>

                  {/* Non-Striker */}
                  <tr className="hover:bg-surface-elevated/40 transition-colors">
                    <td className="py-3.5 px-6 font-sans flex items-center gap-2.5 font-medium text-text-muted">
                      <span className="w-2 h-2 rounded-full bg-border-light shrink-0" />
                      <span className="truncate max-w-[150px]">
                        {nonStriker ? nonStriker.name : 'Non-Striker'}
                      </span>
                      {nonStriker && match.jokerPlayerIds?.includes(nonStriker.id) && (
                        <JokerBadge size="xs" />
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-white text-base">
                      {nonStrikerStats ? nonStrikerStats.runs : 0}
                    </td>
                    <td className="py-3.5 px-4 text-right text-text-muted">
                      {nonStrikerStats ? nonStrikerStats.ballsFaced : 0}
                    </td>
                    <td className="py-3.5 px-4 text-right text-text-muted">
                      {nonStrikerStats ? nonStrikerStats.fours : 0}
                    </td>
                    <td className="py-3.5 px-4 text-right text-text-muted">
                      {nonStrikerStats ? nonStrikerStats.sixes : 0}
                    </td>
                    <td className="py-3.5 px-6 text-right font-medium text-text">
                      {nonStrikerStats ? nonStrikerStats.strikeRate : '0.0'}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Active Bowler Card */}
          <div className="bg-surface-card border border-border-custom rounded-2xl p-6 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-border-custom">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-surface-elevated border border-border-custom flex items-center justify-center text-text-muted">
                  <span className="material-symbols-outlined text-[20px]">sports_baseball</span>
                </div>
                <div>
                  <h3 className="font-display font-semibold text-text text-sm flex items-center gap-1.5">
                    <span>{bowler ? bowler.name : 'Select Bowler'}</span>
                    {bowler && match.jokerPlayerIds?.includes(bowler.id) && (
                      <JokerBadge size="xs" />
                    )}
                  </h3>
                  <p className="text-xs text-text-subtle">
                    {bowler ? `${bowler.role} • Spell in progress` : 'Over finished'}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-right">
                <div>
                  <span className="font-mono text-xs text-text-muted">ECONOMY</span>
                  <p className="font-mono text-sm font-semibold text-text">
                    {bowlerStats ? bowlerStats.economy : '0.00'}
                  </p>
                </div>
                {!isReadOnly && (
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setShowBowlerSelect(true)}
                      className="px-2.5 py-1.5 rounded-lg bg-surface-elevated hover:bg-border-custom border border-border-custom text-text hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm"
                      title="Select / change current bowler"
                    >
                      <UserCheck className="w-3.5 h-3.5 text-primary" />
                      <span>Change Bowler</span>
                    </button>
                    <button
                      onClick={handleChangeOverManual}
                      className="px-2.5 py-1.5 rounded-lg bg-surface-elevated hover:bg-border-custom border border-border-custom text-amber-400 hover:text-amber-300 text-xs font-semibold flex items-center gap-1 transition-all"
                      title="Manually end current over"
                    >
                      <RotateCw className="w-3.5 h-3.5 text-amber-400" />
                      <span>Change Over</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Bowler Figures */}
            <div className="grid grid-cols-5 gap-3 pt-4 text-center font-mono">
              <div className="p-2.5 rounded-xl bg-surface-subtle border border-border-custom/50">
                <span className="text-[11px] text-text-subtle block">OVERS</span>
                <span className="text-sm font-bold text-text mt-0.5 block">
                  {bowlerStats ? bowlerStats.overs : '0.0'}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-surface-subtle border border-border-custom/50">
                <span className="text-[11px] text-text-subtle block">MAIDENS</span>
                <span className="text-sm font-bold text-text mt-0.5 block">
                  {bowlerStats ? bowlerStats.maidens : 0}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-surface-subtle border border-border-custom/50">
                <span className="text-[11px] text-text-subtle block">RUNS</span>
                <span className="text-sm font-bold text-text mt-0.5 block">
                  {bowlerStats ? bowlerStats.runsConceded : 0}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-surface-subtle border border-border-custom/50">
                <span className="text-[11px] text-primary block">WICKETS</span>
                <span className="text-sm font-bold text-primary mt-0.5 block">
                  {bowlerStats ? bowlerStats.wickets : 0}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-surface-subtle border border-border-custom/50">
                <span className="text-[11px] text-text-subtle block">ECONOMY</span>
                <span className="text-sm font-bold text-text mt-0.5 block">
                  {bowlerStats ? bowlerStats.economy : '0.00'}
                </span>
              </div>
            </div>
          </div>

          {/* Current Over Clean Balls Strip */}
          <div className="bg-surface-card border border-border-custom rounded-2xl p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <span className="font-display font-bold text-xs uppercase tracking-wider text-text">
                  This Over (Over {currentOverNum})
                </span>
                <span className="text-[11px] font-mono text-primary bg-primary/10 px-2 py-0.5 rounded">
                  In Progress
                </span>
              </div>
              <span className="font-mono text-xs text-text-muted">
                {currentOverRuns} run{currentOverRuns === 1 ? '' : 's'} scored
              </span>
            </div>

            <div className="grid grid-cols-6 gap-3">
              {Array.from({ length: Math.max(6, currentOverDeliveries.length) }).map((_, idx) =>
                renderOverBall(currentOverDeliveries[idx] || null, idx)
              )}
            </div>
          </div>

          {/* Clean Commentary / Ball Log Feed */}
          <div className="bg-surface-card border border-border-custom rounded-2xl p-6 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-border-custom">
              <span className="font-display font-bold text-xs uppercase tracking-wider text-text-muted">
                Over Summary Feed
              </span>
              <span className="text-xs font-mono text-text-subtle">
                {match.ballEvents.length} deliveries bowled
              </span>
            </div>

            {match.ballEvents.length === 0 ? (
              <div className="py-8 text-center text-text-muted text-xs font-mono">
                No deliveries bowled yet. Ball-by-ball log will stream here in real-time.
              </div>
            ) : (
              <div className="divide-y divide-border-custom/50 mt-1">
                {[...match.ballEvents]
                  .reverse()
                  .slice(0, 6)
                  .map((b) => {
                    const bStriker = playerNames[b.strikerId] || 'Striker';
                    const bBowler = playerNames[b.bowlerId] || 'Bowler';

                    let badgeContent = String(b.batterRuns);
                    let badgeClass = 'bg-surface-subtle border border-border-custom text-text-muted';

                    if (b.isWicket) {
                      badgeContent = 'W';
                      badgeClass = 'bg-primary text-white font-black shadow-sm shadow-primary/40';
                    } else if (b.batterRuns === 4 || b.isBoundaryFour) {
                      badgeContent = '4';
                      badgeClass = 'bg-surface-elevated border border-border-light text-white font-bold';
                    } else if (b.batterRuns === 6 || b.isBoundarySix) {
                      badgeContent = '6';
                      badgeClass = 'bg-surface-elevated border border-border-light text-white font-bold shadow-[0_0_10px_rgba(225,29,72,0.3)]';
                    } else if (b.extraType !== 'none') {
                      badgeContent = b.extraType === 'wide' ? 'Wd' : b.extraType === 'noBall' ? 'Nb' : 'Ex';
                      badgeClass = 'bg-primary/10 border border-primary/30 text-primary font-bold';
                    }

                    return (
                      <div key={b.id} className="py-3.5 flex items-start gap-3.5">
                        <span
                          className={`w-7 h-7 rounded-lg font-mono text-xs flex items-center justify-center shrink-0 mt-0.5 ${badgeClass}`}
                        >
                          {badgeContent}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between font-mono text-xs">
                            <span className="font-bold text-text">
                              {b.overNumber}.{b.deliveryNumber} • {bStriker}
                            </span>
                            <span className="text-text-subtle">
                              {b.scoreAfterDelivery || `${bBowler}`}
                            </span>
                          </div>
                          <p className="text-sm text-text-muted mt-1 leading-relaxed">
                            {b.commentaryText ||
                              (b.isWicket
                                ? `WICKET! ${bStriker} is dismissed by ${bBowler}.`
                                : `${bBowler} bowls to ${bStriker}, ${b.totalRuns} run(s) scored.`)}
                          </p>
                        </div>
                        {!isReadOnly && (
                          <button
                            onClick={() => setCommentaryEditingBall(b)}
                            className="p-1 rounded bg-surface-subtle hover:bg-surface-elevated text-text-subtle hover:text-white transition-colors"
                            title="Edit ball commentary"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        </div>

        {/* ================= RIGHT COLUMN: SCORING COCKPIT (5 COLS) ================= */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-surface-card border border-border-custom rounded-2xl p-6 lg:p-7 space-y-6 shadow-xl sticky top-24">
            <div className="flex items-center justify-between pb-3 border-b border-border-custom">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-primary" />
                <h2 className="font-display font-bold text-sm tracking-wider text-text uppercase">
                  Scoring Keypad
                </h2>
              </div>
              <span className="font-mono text-[11px] text-text-subtle uppercase">
                Instant Record
              </span>
            </div>

            {/* Main Runs Scoring Grid */}
            <div className="space-y-3">
              {/* Regular Runs (0, 1, 2, 3) */}
              <div className="grid grid-cols-4 gap-2.5">
                {[
                  { val: 0, label: 'Dot' },
                  { val: 1, label: 'Single' },
                  { val: 2, label: 'Two' },
                  { val: 3, label: 'Three' }
                ].map((item) => (
                  <button
                    key={item.val}
                    onClick={() => handleScoreRun(item.val)}
                    disabled={isReadOnly || match.result?.isCompleted}
                    className="h-16 rounded-xl bg-surface-subtle hover:bg-surface-elevated active:scale-95 border border-border-custom transition-all flex flex-col items-center justify-center group disabled:opacity-50"
                  >
                    <span className="font-mono text-xl font-bold text-text group-hover:text-white">
                      {item.val}
                    </span>
                    <span className="text-[10px] font-mono text-text-subtle uppercase">
                      {item.label}
                    </span>
                  </button>
                ))}
              </div>

              {/* Boundaries & Wicket (4, 6, WICKET) */}
              <div className="grid grid-cols-3 gap-2.5">
                {/* 4 Runs */}
                <button
                  onClick={() => handleScoreRun(4)}
                  disabled={isReadOnly || match.result?.isCompleted}
                  className="h-18 py-3 rounded-xl bg-surface-elevated hover:bg-border-custom active:scale-95 border border-border-light transition-all flex flex-col items-center justify-center disabled:opacity-50"
                >
                  <span className="font-mono text-2xl font-bold text-white">4</span>
                  <span className="text-[10px] font-mono uppercase text-text-muted font-bold tracking-wider">
                    FOUR
                  </span>
                </button>

                {/* 6 Runs */}
                <button
                  onClick={() => handleScoreRun(6)}
                  disabled={isReadOnly || match.result?.isCompleted}
                  className="h-18 py-3 rounded-xl bg-surface-elevated hover:bg-border-custom active:scale-95 border border-border-light transition-all flex flex-col items-center justify-center disabled:opacity-50"
                >
                  <span className="font-mono text-2xl font-bold text-white">6</span>
                  <span className="text-[10px] font-mono uppercase text-text-muted font-bold tracking-wider">
                    SIX
                  </span>
                </button>

                {/* WICKET: Crimson Highlighted Button */}
                <button
                  onClick={() => {
                    if (!striker || !nonStriker || !bowler) {
                      if (!bowler) setShowBowlerSelect(true);
                      else alert('Ensure striker and bowler are active.');
                      return;
                    }
                    setIsWicketModalOpen(true);
                  }}
                  disabled={isReadOnly || match.result?.isCompleted}
                  className="h-18 py-3 rounded-xl bg-primary hover:bg-primary-hover active:scale-95 text-white transition-all flex flex-col items-center justify-center shadow-lg shadow-primary/25 disabled:opacity-50"
                >
                  <span className="font-mono text-2xl font-black">OUT</span>
                  <span className="text-[10px] font-mono uppercase tracking-wider font-bold">
                    WICKET
                  </span>
                </button>
              </div>
            </div>

            {/* Extras (WD, NB, B, LB) */}
            <div className="space-y-2 pt-2 border-t border-border-custom">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] uppercase tracking-wider text-text-subtle block">
                  Extras
                </span>
                {selectedExtra !== 'none' && (
                  <span className="text-[10px] font-mono text-primary font-bold">
                    Selected: {selectedExtra.toUpperCase()}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-4 gap-2">
                {[
                  { type: 'wide' as ExtraType, code: 'WD', label: 'WIDE' },
                  { type: 'noBall' as ExtraType, code: 'NB', label: 'NO BALL' },
                  { type: 'bye' as ExtraType, code: 'B', label: 'BYE' },
                  { type: 'legBye' as ExtraType, code: 'LB', label: 'LEG BYE' }
                ].map((ext) => {
                  const isSelected = selectedExtra === ext.type;
                  return (
                    <button
                      key={ext.code}
                      onClick={() => {
                        const next = selectedExtra === ext.type ? 'none' : ext.type;
                        setSelectedExtra(next);
                        if (next !== 'none') {
                          showToast(`Extra Selected: ${ext.code}`);
                        }
                      }}
                      disabled={isReadOnly || match.result?.isCompleted}
                      className={`py-2.5 rounded-lg border font-mono text-xs font-semibold transition-all active:scale-95 ${
                        isSelected
                          ? 'bg-primary/20 border-primary text-primary shadow-sm'
                          : 'bg-surface-subtle hover:bg-surface-elevated border-border-custom text-text'
                      }`}
                    >
                      {ext.code}
                      <span className="block text-[9px] text-text-subtle font-normal">
                        {ext.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick No-Ball + Runs Combos (NB, NB+1, NB+2, NB+3, NB+4, NB+5, NB+6) */}
            <div className="space-y-2 pt-2 border-t border-border-custom">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] uppercase tracking-wider text-text-subtle block">
                  No-Ball Combinations (Free Hit)
                </span>
                <span className="text-[10px] font-mono text-primary font-bold">
                  1 Tap: Extra + Batter Runs
                </span>
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {[
                  { runs: 0, label: 'NB' },
                  { runs: 1, label: 'NB+1' },
                  { runs: 2, label: 'NB+2' },
                  { runs: 3, label: 'NB+3' },
                  { runs: 4, label: 'NB+4' },
                  { runs: 5, label: 'NB+5' },
                  { runs: 6, label: 'NB+6' }
                ].map((nb) => (
                  <button
                    key={nb.label}
                    onClick={() => handleScoreNoBallWithRuns(nb.runs)}
                    disabled={isReadOnly || match.result?.isCompleted}
                    className="py-2.5 px-1 rounded-xl bg-surface-subtle hover:bg-primary/20 hover:border-primary border border-border-custom text-text font-mono text-xs font-bold transition-all active:scale-95 text-center disabled:opacity-50"
                  >
                    <span className="text-primary block text-[11px] font-bold">{nb.label}</span>
                    <span className="text-[9px] text-text-subtle font-normal">
                      {nb.runs === 0 ? 'dot' : `${nb.runs} runs`}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Essential Tactical Actions */}
            <div className="space-y-2 pt-2 border-t border-border-custom">
              <span className="font-mono text-[11px] uppercase tracking-wider text-text-subtle block">
                Match Controls
              </span>
              <div className="grid grid-cols-5 gap-1.5">
                <button
                  onClick={() => {
                    undoBall();
                    showToast('Undid Last Delivery');
                  }}
                  disabled={isReadOnly || match.ballEvents.length === 0}
                  className="py-2.5 px-2 rounded-lg bg-surface-subtle hover:bg-surface-elevated active:scale-95 border border-border-custom text-text-muted hover:text-text text-xs font-medium flex items-center justify-center gap-1 transition-all disabled:opacity-50"
                  title="Undo last delivery"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-text-muted" />
                  <span>Undo</span>
                </button>
                <button
                  onClick={() => {
                    swapStriker();
                    showToast('Swapped Strike');
                  }}
                  disabled={isReadOnly || match.result?.isCompleted}
                  className="py-2.5 px-2 rounded-lg bg-surface-subtle hover:bg-surface-elevated active:scale-95 border border-border-custom text-primary hover:text-primary-light text-xs font-medium flex items-center justify-center gap-1 transition-all disabled:opacity-50"
                  title="Rotate striker"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5 text-primary" />
                  <span>Swap</span>
                </button>
                <button
                  onClick={() => setShowBowlerSelect(true)}
                  disabled={isReadOnly || match.result?.isCompleted}
                  className="py-2.5 px-2 rounded-lg bg-surface-subtle hover:bg-surface-elevated active:scale-95 border border-border-custom text-text hover:text-white text-xs font-medium flex items-center justify-center gap-1 transition-all disabled:opacity-50"
                  title="Change Bowler"
                >
                  <UserCheck className="w-3.5 h-3.5 text-text-muted" />
                  <span>Bowler</span>
                </button>
                <button
                  onClick={handleChangeOverManual}
                  disabled={isReadOnly || match.result?.isCompleted}
                  className="py-2.5 px-2 rounded-lg bg-surface-subtle hover:bg-surface-elevated active:scale-95 border border-border-custom text-amber-400 hover:text-amber-300 text-xs font-medium flex items-center justify-center gap-1 transition-all disabled:opacity-50"
                  title="Change Over"
                >
                  <RotateCw className="w-3.5 h-3.5 text-amber-400" />
                  <span>Over</span>
                </button>
                <button
                  onClick={() => setShowEndMatchConfirm(true)}
                  disabled={isReadOnly || match.result?.isCompleted}
                  className="py-2.5 px-2 rounded-lg bg-primary/20 hover:bg-primary active:scale-95 border border-primary/40 text-white text-xs font-bold flex items-center justify-center gap-1 transition-all disabled:opacity-50"
                  title="End Match and Declare Winner"
                >
                  <Trophy className="w-3.5 h-3.5 text-amber-400" />
                  <span>End</span>
                </button>
              </div>
            </div>

            {/* Innings 1 Concluded Banner to Start Innings 2 */}
            {match.currentInningsNumber === 1 && innings.isCompleted && !isReadOnly && (
              <div className="pt-3 border-t border-border-custom space-y-2">
                <div className="p-3 rounded-xl bg-surface-subtle border border-primary/30 text-center">
                  <p className="text-xs font-bold text-white">1st Innings Concluded</p>
                  <p className="text-[11px] text-text-muted mt-0.5">
                    Target: <strong className="text-primary font-mono">{target} runs</strong>
                  </p>
                  <button
                    onClick={() => setShowStartInn2Modal(true)}
                    className="mt-2.5 w-full py-2 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-all shadow-md shadow-primary/25 flex items-center justify-center gap-1.5"
                  >
                    <span>Start 2nd Innings</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Real-time Dispatched Score Feedback Overlay (Toast) */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 bg-surface-card border border-primary text-text font-mono text-xs font-medium px-4 py-3 rounded-xl shadow-2xl z-50 flex items-center gap-2.5 transition-all duration-300 animate-in fade-in slide-in-from-bottom-2">
          <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
          <span>
            Recorded Delivery: <strong className="text-white font-bold">{toastMessage}</strong>
          </span>
        </div>
      )}

      {/* Bowler Selection Modal */}
      {showBowlerSelect && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl bg-surface-card border border-border-custom p-5 space-y-4 shadow-2xl">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-primary" />
              <span>Select Bowler ({bowlingTeam.name})</span>
            </h3>
            <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
              {bowlingTeam.players.map((p) => {
                const s = innings.bowlingStats[p.id];
                return (
                  <button
                    key={p.id}
                    onClick={() => {
                      changeBowler(p.id);
                      setShowBowlerSelect(false);
                      showToast(`Bowler: ${p.name}`);
                    }}
                    className={`w-full text-left p-2.5 rounded-xl border text-xs flex items-center justify-between transition-colors ${
                      innings.currentBowlerId === p.id
                        ? 'bg-primary/10 border-primary text-white font-bold'
                        : 'bg-surface-subtle border-border-custom text-text-muted hover:text-white hover:bg-surface-elevated'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <span>{p.name}</span>
                      <span className="text-[10px] text-text-subtle font-mono">({p.role})</span>
                      {match.jokerPlayerIds?.includes(p.id) && <JokerBadge size="xs" />}
                    </div>
                    <span className="font-mono text-text-subtle text-[11px]">
                      {s ? `${s.overs} ov, ${s.wickets} wkt` : 'Yet to bowl'}
                    </span>
                  </button>
                );
              })}
            </div>
            <button
              onClick={() => setShowBowlerSelect(false)}
              className="w-full py-2 rounded-xl bg-surface-elevated text-text-muted hover:text-white text-xs font-semibold"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Start 2nd Innings Modal */}
      {showStartInn2Modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-surface-card border border-border-custom p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-extrabold text-white">Start 2nd Innings</h3>
            <p className="text-xs text-text-muted">
              {bowlingTeam.name} need {target} runs to win. Choose openers and bowler:
            </p>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-text mb-1">
                  Striker ({bowlingTeam.name})
                </label>
                <select
                  value={inn2StrikerId}
                  onChange={(e) => setInn2StrikerId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surface-elevated border border-border-custom text-white text-xs outline-none"
                >
                  {bowlingTeam.players.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} {match.jokerPlayerIds?.includes(p.id) ? '🃏 [JOKER]' : ''} ({p.role})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-text mb-1">
                  Non-Striker ({bowlingTeam.name})
                </label>
                <select
                  value={inn2NonStrikerId}
                  onChange={(e) => setInn2NonStrikerId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surface-elevated border border-border-custom text-white text-xs outline-none"
                >
                  {bowlingTeam.players
                    .filter((p) => p.id !== inn2StrikerId)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} {match.jokerPlayerIds?.includes(p.id) ? '🃏 [JOKER]' : ''} ({p.role})
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-text mb-1">
                  Opening Bowler ({battingTeam.name})
                </label>
                <select
                  value={inn2BowlerId}
                  onChange={(e) => setInn2BowlerId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surface-elevated border border-border-custom text-white text-xs outline-none"
                >
                  {battingTeam.players.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} {match.jokerPlayerIds?.includes(p.id) ? '🃏 [JOKER]' : ''} ({p.role})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-border-custom">
              <button
                onClick={() => setShowStartInn2Modal(false)}
                className="px-4 py-2 rounded-xl bg-surface-elevated text-text-muted hover:text-white text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  startSecondInnings(inn2StrikerId, inn2NonStrikerId, inn2BowlerId);
                  setShowStartInn2Modal(false);
                }}
                className="px-5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold"
              >
                Begin 2nd Innings
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Wicket Modal */}
      {striker && nonStriker && bowler && (
        <WicketModal
          isOpen={isWicketModalOpen}
          onClose={() => setIsWicketModalOpen(false)}
          striker={striker}
          nonStriker={nonStriker}
          bowler={bowler}
          fieldingPlayers={bowlingTeam.players}
          availableBatters={availableBatters}
          isFreeHit={innings.isFreeHitActive}
          jokerPlayerIds={match.jokerPlayerIds}
          onSubmit={handleWicketSubmit}
        />
      )}

      {/* Edit Ball Modal */}
      <EditBallModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        balls={match.ballEvents}
        playerNames={playerNames}
        onEdit={editBall}
        onDelete={deleteBall}
      />

      {/* DLS Rain Interruption Modal */}
      <DLSModal
        isOpen={isDLSModalOpen}
        onClose={() => setIsDLSModalOpen(false)}
        match={match}
        onApplyDLS={applyDLSTarget}
      />

      {/* Social Media Poster Generator Modal */}
      <MatchPosterModal
        isOpen={isPosterModalOpen}
        onClose={() => setIsPosterModalOpen(false)}
        match={match}
      />

      {/* Cricbuzz Commentary Editor Modal */}
      {!isReadOnly && commentaryEditingBall && (
        <CommentaryEditorModal
          isOpen={!!commentaryEditingBall}
          onClose={() => setCommentaryEditingBall(null)}
          ball={commentaryEditingBall}
          playerNames={playerNames}
          fieldingPlayers={bowlingTeam.players}
          jokerPlayerIds={match.jokerPlayerIds}
          onSave={editBall}
        />
      )}

      {/* 3-Second Over Complete Popup */}
      {overCompletePopup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-sm rounded-3xl bg-surface-card border-2 border-primary/40 p-6 space-y-4 shadow-2xl text-center relative overflow-hidden">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-primary/10 border border-primary/30 flex items-center justify-center text-primary">
              <span className="font-display font-black text-2xl">{overCompletePopup.overNumber}</span>
            </div>
            <div>
              <span className="font-mono text-xs uppercase tracking-widest text-primary font-bold">
                OVER COMPLETED
              </span>
              <h3 className="font-display text-xl font-bold text-white uppercase mt-0.5">
                Over {overCompletePopup.overNumber} Finished
              </h3>
              <p className="text-xs text-text-muted mt-1">
                Spell by <strong className="text-white">{overCompletePopup.bowlerName}</strong>
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs font-mono py-2">
              <div className="p-2.5 rounded-xl bg-surface-elevated border border-border-custom">
                <span className="text-[10px] text-text-subtle block uppercase">Runs in Over</span>
                <span className="text-base font-bold text-white">{overCompletePopup.runsInOver}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-surface-elevated border border-border-custom">
                <span className="text-[10px] text-primary block uppercase">Wickets</span>
                <span className="text-base font-bold text-primary">{overCompletePopup.wicketsInOver}</span>
              </div>
            </div>
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between text-[11px] font-mono text-text-muted">
                <span>Select next bowler in</span>
                <span className="text-primary font-bold">{overCountdown}s</span>
              </div>
              <div className="w-full h-1.5 bg-surface-elevated rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary transition-all duration-1000"
                  style={{ width: `${(overCountdown / 3) * 100}%` }}
                />
              </div>
            </div>
            <button
              onClick={() => {
                setOverCompletePopup(null);
                setShowBowlerSelect(true);
              }}
              className="w-full py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold uppercase tracking-wider transition-all shadow-md shadow-primary/25"
            >
              Select Next Bowler Now
            </button>
          </div>
        </div>
      )}

      {/* Batsman Out Popup */}
      {batsmanOutPopup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-sm rounded-3xl bg-surface-card border-2 border-primary p-6 space-y-4 shadow-2xl text-center relative overflow-hidden">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-primary text-white flex items-center justify-center shadow-lg shadow-primary/40 animate-pulse">
              <span className="font-display font-black text-xl">OUT</span>
            </div>
            <div>
              <span className="font-mono text-xs uppercase tracking-widest text-primary font-bold">
                WICKET FALL • {batsmanOutPopup.dismissalDesc}
              </span>
              <h3 className="font-display text-xl font-extrabold text-white uppercase mt-0.5">
                {batsmanOutPopup.batterName}
              </h3>
              <p className="text-xs text-text-muted mt-1">
                b <strong className="text-white">{batsmanOutPopup.bowlerName}</strong>
              </p>
            </div>
            <div className="grid grid-cols-4 gap-2 text-xs font-mono py-2">
              <div className="p-2 rounded-xl bg-surface-elevated border border-border-custom">
                <span className="text-[10px] text-text-subtle block uppercase">Runs</span>
                <span className="text-base font-bold text-white">{batsmanOutPopup.runs}</span>
              </div>
              <div className="p-2 rounded-xl bg-surface-elevated border border-border-custom">
                <span className="text-[10px] text-text-subtle block uppercase">Balls</span>
                <span className="text-base font-bold text-white">{batsmanOutPopup.ballsFaced}</span>
              </div>
              <div className="p-2 rounded-xl bg-surface-elevated border border-border-custom">
                <span className="text-[10px] text-text-subtle block uppercase">4s/6s</span>
                <span className="text-base font-bold text-white">{batsmanOutPopup.fours}/{batsmanOutPopup.sixes}</span>
              </div>
              <div className="p-2 rounded-xl bg-surface-elevated border border-border-custom">
                <span className="text-[10px] text-text-subtle block uppercase">SR</span>
                <span className="text-base font-bold text-white">{batsmanOutPopup.strikeRate}</span>
              </div>
            </div>
            {batsmanOutPopup.incomingBatterName && (
              <p className="text-xs text-emerald-400 font-medium">
                Incoming Batter: <strong>{batsmanOutPopup.incomingBatterName}</strong>
              </p>
            )}
            <button
              onClick={() => setBatsmanOutPopup(null)}
              className="w-full py-2.5 rounded-xl bg-surface-elevated hover:bg-border-custom text-white text-xs font-bold uppercase tracking-wider transition-all"
            >
              Continue ({batsmanOutCountdown}s)
            </button>
          </div>
        </div>
      )}

      {/* End Match Early Confirmation Modal */}
      {showEndMatchConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md rounded-2xl bg-surface-card border-2 border-primary/40 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-2.5 border-b border-border-custom pb-3">
              <Trophy className="w-5 h-5 text-primary" />
              <h3 className="font-display text-base font-bold text-white uppercase tracking-wider">
                End Match &amp; Declare Winner
              </h3>
            </div>
            <p className="text-xs text-text-muted">
              Conclude the match immediately based on the current position of the game. The winning team will be announced and the match pushed into completed matches.
            </p>
            <div className="p-3.5 rounded-xl bg-surface-elevated border border-border-custom space-y-2 text-xs font-mono">
              <div className="flex items-center justify-between">
                <span className="text-text-muted">{match.teamA.name}:</span>
                <span className="text-white font-bold">
                  {match.innings1.battingTeamId === match.teamA.id
                    ? `${match.innings1.totalRuns}/${match.innings1.totalWickets} (${match.innings1.oversFormatted} ov)`
                    : match.innings2
                    ? `${match.innings2.totalRuns}/${match.innings2.totalWickets} (${match.innings2.oversFormatted} ov)`
                    : 'Yet to bat'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-muted">{match.teamB.name}:</span>
                <span className="text-white font-bold">
                  {match.innings1.battingTeamId === match.teamB.id
                    ? `${match.innings1.totalRuns}/${match.innings1.totalWickets} (${match.innings1.oversFormatted} ov)`
                    : match.innings2
                    ? `${match.innings2.totalRuns}/${match.innings2.totalWickets} (${match.innings2.oversFormatted} ov)`
                    : 'Yet to bat'}
                </span>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setShowEndMatchConfirm(false)}
                className="px-4 py-2 rounded-xl bg-surface-elevated text-text-muted hover:text-white text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  endMatch();
                  setShowEndMatchConfirm(false);
                }}
                className="px-5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold uppercase tracking-wider shadow-md shadow-primary/30"
              >
                Confirm End Match
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
