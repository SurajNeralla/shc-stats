import React, { useState, useEffect, useRef } from 'react';
import { useGullyStore } from '../store/useGullyStore';
import { DismissalType, ExtraType } from '../types';
import { ArrowLeft, Mic, MicOff, RotateCcw, ArrowLeftRight, Trophy } from 'lucide-react';

interface ScoringViewProps {
  onBack: () => void;
  onViewScorecard?: () => void;
  readOnly?: boolean;
}

export const ScoringView: React.FC<ScoringViewProps> = ({
  onBack,
  onViewScorecard,
  readOnly = false
}) => {
  const {
    activeMatch,
    recordBall,
    undoLastBall,
    swapStrike,
    changeBowler,
    changeBatter,
    startSecondInnings,
    endMatch
  } = useGullyStore();

  const [selectedExtra, setSelectedExtra] = useState<ExtraType>('none');
  const [showWicketModal, setShowWicketModal] = useState(false);
  const [showBowlerModal, setShowBowlerModal] = useState(false);
  const [showBatterModal, setShowBatterModal] = useState<'striker' | 'nonStriker' | null>(null);
  const [dismissalType, setDismissalType] = useState<DismissalType>('bowled');
  const [incomingBatterId, setIncomingBatterId] = useState<string>('');
  const [isListening, setIsListening] = useState(false);
  const [voiceToast, setVoiceToast] = useState<string | null>(null);
  const [showOverCompleteModal, setShowOverCompleteModal] = useState(false);
  const [showInn2Modal, setShowInn2Modal] = useState(false);
  const [inn2StrikerId, setInn2StrikerId] = useState('');
  const [inn2NonStrikerId, setInn2NonStrikerId] = useState('');
  const [inn2BowlerId, setInn2BowlerId] = useState('');
  const prevLegalBallsRef = useRef<number>(activeMatch?.currentInnings === 1 ? activeMatch.innings1.legalBalls : activeMatch?.innings2?.legalBalls || 0);
  const prevInn1DoneRef = useRef<boolean>(Boolean(activeMatch?.innings1.isCompleted));

  if (!activeMatch) return null;

  const inn = activeMatch.currentInnings === 1 ? activeMatch.innings1 : activeMatch.innings2 || activeMatch.innings1;
  const battingTeam = inn.battingTeamId === activeMatch.teamA.id ? activeMatch.teamA : activeMatch.teamB;
  const bowlingTeam = inn.battingTeamId === activeMatch.teamA.id ? activeMatch.teamB : activeMatch.teamA;

  const striker = battingTeam.players.find((p) => p.id === inn.strikerId);
  const nonStriker = battingTeam.players.find((p) => p.id === inn.nonStrikerId);
  const bowler = bowlingTeam.players.find((p) => p.id === inn.bowlerId);

  const oversText = `${Math.floor(inn.legalBalls / 6)}.${inn.legalBalls % 6}`;
  const currentOverNum = Math.floor(inn.legalBalls / 6);
  const currentOverBalls = inn.balls.filter((b) => b.over === currentOverNum);

  const availableBatters = battingTeam.players.filter(
    (p) => p.id !== inn.strikerId && p.id !== inn.nonStrikerId
  );

  const getBatterScore = (playerId: string) => {
    let runs = 0;
    let balls = 0;
    inn.balls.forEach((b) => {
      if (b.strikerId === playerId) {
        if (b.extraType === 'none' || b.extraType === 'noBall') {
          runs += b.runs;
        }
        if (b.isLegal) balls += 1;
      }
    });
    return { runs, balls };
  };

  const strikerScore = getBatterScore(inn.strikerId);
  const nonStrikerScore = getBatterScore(inn.nonStrikerId);

  const getBowlerFigures = (playerId: string) => {
    let legalBalls = 0;
    let runs = 0;
    let wickets = 0;
    inn.balls.forEach((b) => {
      if (b.bowlerId === playerId) {
        if (b.isLegal) legalBalls += 1;
        if (b.extraType !== 'bye' && b.extraType !== 'legBye') {
          runs += b.runs + b.extraRuns;
        }
        if (b.isWicket && b.dismissalType !== 'run_out') {
          wickets += 1;
        }
      }
    });
    const overs = `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;
    const econ = legalBalls > 0 ? ((runs / legalBalls) * 6).toFixed(1) : '0.0';
    return { overs, runs, wickets, econ };
  };

  const bowlerFigures = getBowlerFigures(inn.bowlerId);

  useEffect(() => {
    if (
      !readOnly &&
      inn.legalBalls > prevLegalBallsRef.current &&
      inn.legalBalls > 0 &&
      inn.legalBalls % 6 === 0 &&
      !inn.isCompleted
    ) {
      setShowOverCompleteModal(true);
    }
    prevLegalBallsRef.current = inn.legalBalls;
  }, [inn.legalBalls, inn.isCompleted, readOnly]);

  // Auto-open 2nd Innings Openers & Bowler popup when 1st innings completes
  useEffect(() => {
    if (
      !readOnly &&
      activeMatch.currentInnings === 1 &&
      activeMatch.innings1.isCompleted &&
      !prevInn1DoneRef.current
    ) {
      setInn2StrikerId(bowlingTeam.players[0]?.id || '');
      setInn2NonStrikerId(bowlingTeam.players[1]?.id || bowlingTeam.players[0]?.id || '');
      setInn2BowlerId(battingTeam.players[0]?.id || '');
      setShowInn2Modal(true);
    }
    prevInn1DoneRef.current = activeMatch.innings1.isCompleted;
  }, [activeMatch.currentInnings, activeMatch.innings1.isCompleted, readOnly, bowlingTeam.players, battingTeam.players]);

  const showVoiceFeedback = (msg: string) => {
    setVoiceToast(msg);
    setTimeout(() => setVoiceToast(null), 2000);
  };

  // Web Speech API voice scoring
  const toggleVoice = () => {
    if (readOnly || activeMatch.status === 'completed') return;
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      showVoiceFeedback('Voice not supported on this browser');
      return;
    }

    if (isListening) {
      setIsListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    setIsListening(true);
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript.toLowerCase().trim();
      showVoiceFeedback(`Heard: "${transcript}"`);

      if (transcript.includes('four') || transcript.includes('4')) {
        recordBall({ runs: 4, extraType: selectedExtra });
        setSelectedExtra('none');
      } else if (transcript.includes('six') || transcript.includes('6')) {
        recordBall({ runs: 6, extraType: selectedExtra });
        setSelectedExtra('none');
      } else if (transcript.includes('wide')) {
        recordBall({ runs: 0, extraType: 'wide' });
      } else if (transcript.includes('no ball')) {
        recordBall({ runs: 0, extraType: 'noBall' });
      } else if (transcript.includes('out') || transcript.includes('wicket')) {
        setShowWicketModal(true);
      } else if (transcript.includes('single') || transcript.includes('one') || transcript.includes('1')) {
        recordBall({ runs: 1, extraType: selectedExtra });
        setSelectedExtra('none');
      } else if (transcript.includes('two') || transcript.includes('2')) {
        recordBall({ runs: 2, extraType: selectedExtra });
        setSelectedExtra('none');
      } else if (transcript.includes('three') || transcript.includes('3')) {
        recordBall({ runs: 3, extraType: selectedExtra });
        setSelectedExtra('none');
      } else if (transcript.includes('dot') || transcript.includes('zero') || transcript.includes('0')) {
        recordBall({ runs: 0, extraType: selectedExtra });
        setSelectedExtra('none');
      }
      setIsListening(false);
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
    recognition.start();
  };

  useEffect(() => {
    if (availableBatters.length > 0 && !incomingBatterId) {
      setIncomingBatterId(availableBatters[0].id);
    }
  }, [availableBatters, incomingBatterId]);

  const handleRun = (runs: number) => {
    if (readOnly || activeMatch.status === 'completed' || inn.isCompleted) return;
    recordBall({ runs, extraType: selectedExtra });
    setSelectedExtra('none');
  };

  return (
    <div className="space-y-4 pb-24">
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-sm text-zinc-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>
        <div className="flex items-center gap-2">
          {onViewScorecard && (
            <button
              onClick={onViewScorecard}
              className="px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/20 border border-indigo-500/40 text-indigo-300 hover:bg-indigo-500/30 transition-colors"
            >
              Scorecard
            </button>
          )}
          <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-zinc-900 border border-zinc-800 text-zinc-300">
            {activeMatch.format}
          </span>
          {!readOnly && activeMatch.status === 'live' && (
            <button
              onClick={endMatch}
              className="px-3 py-1 rounded-full text-xs font-semibold bg-zinc-900 border border-zinc-700 text-zinc-200 hover:bg-zinc-800 flex items-center gap-1"
            >
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              <span>End</span>
            </button>
          )}
        </div>
      </div>

      {/* Scoreboard Card */}
      <div className="p-5 rounded-2xl bg-[#111116] border border-zinc-800/80 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-zinc-400 uppercase tracking-wider font-semibold">
              {battingTeam.name} • Innings {inn.inningsNumber}
            </p>
            <div className="flex items-baseline gap-2.5 mt-1">
              <span className="text-5xl font-bold text-white tracking-tight">
                {inn.totalRuns}/{inn.wickets}
              </span>
              <span className="text-lg text-zinc-400 font-medium">({oversText} ov)</span>
            </div>
          </div>
          {activeMatch.currentInnings === 2 && (
            <div className="text-right">
              <span className="text-[11px] text-zinc-400 block">Target</span>
              <span className="text-lg font-bold text-emerald-400">
                {activeMatch.innings1.totalRuns + 1}
              </span>
            </div>
          )}
        </div>

        {activeMatch.resultText && (
          <div className="space-y-2">
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-sm font-semibold text-center">
              🏆 {activeMatch.resultText}
            </div>
            {onViewScorecard && (
              <button
                onClick={onViewScorecard}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#2c2564] to-[#0e4e92] border border-indigo-400/30 text-white text-xs font-bold uppercase tracking-wider hover:opacity-95 transition-opacity"
              >
                View Full Scorecard
              </button>
            )}
          </div>
        )}

        {/* Batters & Bowler */}
        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-zinc-800/80 text-xs">
          <div className="space-y-1">
            <span className="text-[11px] text-zinc-500 block">Batting</span>
            <p className="font-semibold text-white truncate">
              {striker?.name || 'Batter 1'} *{striker?.isCommon ? ' (Common)' : ''}{' '}
              <span className="text-emerald-400 font-bold">
                {strikerScore.runs}({strikerScore.balls})
              </span>
            </p>
            <p className="text-zinc-400 truncate">
              {nonStriker?.name || 'Batter 2'}
              {nonStriker?.isCommon ? ' (Common)' : ''}{' '}
              <span className="text-zinc-300">
                {nonStrikerScore.runs}({nonStrikerScore.balls})
              </span>
            </p>
            {!readOnly && (
              <div className="flex gap-2 pt-0.5">
                <button
                  onClick={() => setShowBatterModal('striker')}
                  className="text-[11px] text-emerald-400 hover:underline"
                >
                  Change striker
                </button>
                <button
                  onClick={() => setShowBatterModal('nonStriker')}
                  className="text-[11px] text-zinc-400 hover:text-white hover:underline"
                >
                  Change non-striker
                </button>
              </div>
            )}
          </div>
          <div className="space-y-1 text-right">
            <span className="text-[11px] text-zinc-500 block">Bowling</span>
            <p className="font-semibold text-white truncate">
              {bowler?.name || 'Bowler'}
              {bowler?.isCommon ? ' (Common)' : ''}
            </p>
            <p className="text-xs text-emerald-400 font-semibold">
              {bowlerFigures.wickets}-{bowlerFigures.runs} ({bowlerFigures.overs} ov) • Econ {bowlerFigures.econ}
            </p>
            {!readOnly && (
              <button
                onClick={() => setShowBowlerModal(true)}
                className="text-[11px] text-emerald-400 hover:underline"
              >
                Change bowler
              </button>
            )}
          </div>
        </div>

        {/* This Over */}
        <div className="pt-3 border-t border-zinc-800/80 flex items-center gap-2 overflow-x-auto">
          <span className="text-[11px] text-zinc-500 shrink-0">Over {currentOverNum + 1}:</span>
          {currentOverBalls.length === 0 ? (
            <span className="text-xs text-zinc-600">No balls yet</span>
          ) : (
            currentOverBalls.map((b) => (
              <span
                key={b.id}
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                  b.isWicket
                    ? 'bg-rose-500 text-white'
                    : b.runs === 4 || b.runs === 6
                    ? 'bg-emerald-500 text-black'
                    : 'bg-zinc-800 text-zinc-200'
                }`}
              >
                {b.isWicket
                  ? 'W'
                  : b.extraType === 'wide'
                  ? 'WD'
                  : b.extraType === 'noBall'
                  ? 'NB'
                  : b.runs}
              </span>
            ))
          )}
        </div>
      </div>

      {/* Start 2nd Innings Prompt */}
      {!readOnly && activeMatch.currentInnings === 1 && inn.isCompleted && (
        <div className="grid grid-cols-3 gap-2">
          <button
            onClick={() => {
              setInn2StrikerId(bowlingTeam.players[0]?.id || '');
              setInn2NonStrikerId(bowlingTeam.players[1]?.id || bowlingTeam.players[0]?.id || '');
              setInn2BowlerId(battingTeam.players[0]?.id || '');
              setShowInn2Modal(true);
            }}
            className="col-span-2 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-sm transition-colors"
          >
            Start 2nd Innings (Target: {inn.totalRuns + 1})
          </button>
          <button
            onClick={undoLastBall}
            className="py-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 text-zinc-300 font-semibold text-xs flex items-center justify-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Undo</span>
          </button>
        </div>
      )}

      {/* Voice Toast */}
      {voiceToast && (
        <div className="p-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-center text-xs text-emerald-400 font-medium">
          {voiceToast}
        </div>
      )}

      {/* Scoring Keypad */}
      {!readOnly && activeMatch.status === 'live' && !inn.isCompleted && (
        <div className="p-4 rounded-2xl bg-[#111116] border border-zinc-800/80 space-y-3">
          {/* Voice Bar */}
          <button
            onClick={toggleVoice}
            className={`w-full py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-colors ${
              isListening
                ? 'bg-rose-500/20 border-rose-500 text-rose-400 animate-pulse'
                : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:bg-zinc-800'
            }`}
          >
            {isListening ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
            <span>
              {isListening ? 'Listening... say "four", "wide", "out"' : 'Tap to say it: "four", "wide", "out"'}
            </span>
          </button>

          {/* Runs Grid */}
          <div className="grid grid-cols-4 gap-2">
            {[0, 1, 2, 3, 4, 6].map((r) => (
              <button
                key={r}
                onClick={() => handleRun(r)}
                className={`py-4 rounded-xl font-bold text-lg transition-transform active:scale-95 ${
                  r === 4 || r === 6
                    ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-400'
                    : 'bg-zinc-900 border border-zinc-800 text-white hover:bg-zinc-800'
                }`}
              >
                {r}
              </button>
            ))}
            <button
              onClick={() => setShowWicketModal(true)}
              className="col-span-2 py-4 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-bold text-base active:scale-95 transition-transform"
            >
              OUT
            </button>
          </div>

          {/* Extras */}
          <div className="grid grid-cols-4 gap-2">
            <button
              onClick={() => {
                recordBall({ runs: 0, extraType: 'wide' });
                setSelectedExtra('none');
              }}
              className="py-2.5 rounded-xl text-xs font-bold border bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/40 text-amber-400 active:scale-95 transition-transform"
            >
              WD (+1)
            </button>
            <button
              onClick={() => {
                recordBall({ runs: 0, extraType: 'noBall' });
                setSelectedExtra('none');
              }}
              className="py-2.5 rounded-xl text-xs font-bold border bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/40 text-amber-400 active:scale-95 transition-transform"
            >
              NB (+1)
            </button>
            {(
              [
                { id: 'bye', label: 'B' },
                { id: 'legBye', label: 'LB' }
              ] as { id: ExtraType; label: string }[]
            ).map((ext) => (
              <button
                key={ext.id}
                onClick={() => setSelectedExtra(selectedExtra === ext.id ? 'none' : ext.id)}
                className={`py-2.5 rounded-xl text-xs font-bold border transition-colors ${
                  selectedExtra === ext.id
                    ? 'bg-amber-500/20 border-amber-500 text-amber-400'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-300'
                }`}
              >
                {ext.label}
              </button>
            ))}
          </div>

          {/* Wide + Extra Runs (WD+1 .. WD+4) */}
          <div className="grid grid-cols-4 gap-1.5">
            {[1, 2, 3, 4].map((wdRuns) => (
              <button
                key={`wd-${wdRuns}`}
                onClick={() => {
                  recordBall({ runs: wdRuns, extraType: 'wide' });
                  setSelectedExtra('none');
                }}
                className="py-2 rounded-xl bg-zinc-900 hover:bg-amber-500/15 border border-zinc-800 hover:border-amber-500/30 text-amber-400 text-[11px] font-bold active:scale-95 transition-transform"
              >
                WD+{wdRuns}
              </button>
            ))}
          </div>

          {/* No-Ball + Runs Combos (NB+0 .. NB+6) */}
          <div className="grid grid-cols-7 gap-1">
            {[0, 1, 2, 3, 4, 5, 6].map((nbRuns) => (
              <button
                key={`nb-${nbRuns}`}
                onClick={() => {
                  recordBall({ runs: nbRuns, extraType: 'noBall' });
                  setSelectedExtra('none');
                }}
                className="py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-400 text-[11px] font-bold active:scale-95 transition-transform"
              >
                NB+{nbRuns}
              </button>
            ))}
          </div>

          {/* Controls */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              onClick={undoLastBall}
              disabled={
                inn.balls.length === 0 &&
                !(activeMatch.currentInnings === 2 && activeMatch.innings1.balls.length > 0)
              }
              className="py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-semibold text-zinc-300 flex items-center justify-center gap-1.5 disabled:opacity-40"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Undo</span>
            </button>
            <button
              onClick={swapStrike}
              className="py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-semibold text-zinc-300 flex items-center justify-center gap-1.5"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>Swap Strike</span>
            </button>
          </div>
        </div>
      )}

      {/* Wicket Modal */}
      {showWicketModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80">
          <div className="w-full max-w-sm rounded-2xl bg-[#111116] border border-zinc-800 p-5 space-y-4">
            <h3 className="text-base font-bold text-white">Wicket!</h3>
            <div className="space-y-2">
              <label className="text-xs text-zinc-400 block">Dismissal Type</label>
              <select
                value={dismissalType}
                onChange={(e) => setDismissalType(e.target.value as DismissalType)}
                className="w-full px-3 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white outline-none"
              >
                <option value="bowled">Bowled</option>
                <option value="caught">Caught</option>
                <option value="lbw">LBW</option>
                <option value="run_out">Run Out</option>
                <option value="stumped">Stumped</option>
                <option value="hit_wicket">Hit Wicket</option>
              </select>
            </div>
            {availableBatters.length > 0 && (
              <div className="space-y-2">
                <label className="text-xs text-zinc-400 block">Next Batter</label>
                <select
                  value={incomingBatterId}
                  onChange={(e) => setIncomingBatterId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white outline-none"
                >
                  {availableBatters.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setShowWicketModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-zinc-900 text-zinc-400 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  recordBall({
                    runs: 0,
                    extraType: selectedExtra,
                    isWicket: true,
                    dismissalType,
                    incomingBatterId
                  });
                  setSelectedExtra('none');
                  setShowWicketModal(false);
                }}
                className="flex-1 py-2.5 rounded-xl bg-rose-500 text-white text-xs font-bold"
              >
                Confirm Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bowler Modal */}
      {showBowlerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80">
          <div className="w-full max-w-sm rounded-2xl bg-[#111116] border border-zinc-800 p-5 space-y-3">
            <h3 className="text-base font-bold text-white">Select Bowler</h3>
            <div className="space-y-1.5 max-h-60 overflow-y-auto">
              {bowlingTeam.players.map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    changeBowler(p.id);
                    setShowBowlerModal(false);
                  }}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium ${
                    p.id === inn.bowlerId
                      ? 'bg-emerald-500/20 border border-emerald-500 text-emerald-400'
                      : 'bg-zinc-900 text-white hover:bg-zinc-800'
                  }`}
                >
                  {p.name}
                </button>
              ))}
            </div>
            <button
              onClick={() => setShowBowlerModal(false)}
              className="w-full py-2.5 rounded-xl bg-zinc-900 text-zinc-400 text-xs font-semibold"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Change Batter Modal */}
      {showBatterModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80">
          <div className="w-full max-w-sm rounded-2xl bg-[#111116] border border-zinc-800 p-5 space-y-3">
            <h3 className="text-base font-bold text-white">
              Select {showBatterModal === 'striker' ? 'Striker' : 'Non-Striker'}
            </h3>
            <div className="space-y-1.5 max-h-60 overflow-y-auto">
              {battingTeam.players.map((p) => {
                const isCurrent =
                  (showBatterModal === 'striker' && p.id === inn.strikerId) ||
                  (showBatterModal === 'nonStriker' && p.id === inn.nonStrikerId);
                return (
                  <button
                    key={p.id}
                    onClick={() => {
                      changeBatter(showBatterModal, p.id);
                      setShowBatterModal(null);
                    }}
                    className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium ${
                      isCurrent
                        ? 'bg-emerald-500/20 border border-emerald-500 text-emerald-400'
                        : 'bg-zinc-900 text-white hover:bg-zinc-800'
                    }`}
                  >
                    {p.name}
                    {p.isCommon ? ' (Common)' : ''}
                  </button>
                );
              })}
            </div>
            <button
              onClick={() => setShowBatterModal(null)}
              className="w-full py-2.5 rounded-xl bg-zinc-900 text-zinc-400 text-xs font-semibold"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Over Complete Popup: Score, Batsmen's Scores & Select Next Bowler */}
      {showOverCompleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl bg-[#111116] border border-emerald-500/40 p-5 space-y-4">
            <div className="text-center space-y-1 border-b border-zinc-800 pb-3">
              <span className="text-[11px] font-bold uppercase tracking-widest text-emerald-400">
                Over {Math.floor(inn.legalBalls / 6)} Complete
              </span>
              <div className="text-3xl font-bold text-white">
                {inn.totalRuns}/{inn.wickets}{' '}
                <span className="text-sm font-normal text-zinc-400">({oversText} ov)</span>
              </div>
              <p className="text-xs text-zinc-400">{battingTeam.name}</p>
            </div>

            <div className="p-3 rounded-xl bg-zinc-900/80 border border-zinc-800 space-y-1.5 text-xs">
              <span className="text-[10px] uppercase tracking-wider text-zinc-500 block">
                Batsmen at Crease
              </span>
              <div className="flex items-center justify-between text-white font-semibold">
                <span>{striker?.name || 'Batter 1'} *</span>
                <span className="text-emerald-400">
                  {strikerScore.runs} ({strikerScore.balls})
                </span>
              </div>
              <div className="flex items-center justify-between text-zinc-300">
                <span>{nonStriker?.name || 'Batter 2'}</span>
                <span>
                  {nonStrikerScore.runs} ({nonStrikerScore.balls})
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-semibold text-zinc-300 block">
                Select Next Bowler ({bowlingTeam.name})
              </span>
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {bowlingTeam.players.map((p) => (
                  <button
                    key={`next-b-${p.id}`}
                    onClick={() => {
                      changeBowler(p.id);
                      setShowOverCompleteModal(false);
                    }}
                    className={`w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      p.id === inn.bowlerId
                        ? 'bg-zinc-800 text-zinc-300 border border-zinc-700'
                        : 'bg-zinc-900 text-white hover:bg-emerald-500/20 hover:border-emerald-500 border border-zinc-800'
                    }`}
                  >
                    {p.name}
                    {p.isCommon ? ' (Common)' : ''}
                    {p.id === inn.bowlerId ? ' (Last over)' : ''}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2nd Innings Opening Players & Bowler Popup */}
      {showInn2Modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              startSecondInnings({
                strikerId: inn2StrikerId,
                nonStrikerId: inn2NonStrikerId,
                bowlerId: inn2BowlerId
              });
              setShowInn2Modal(false);
            }}
            className="w-full max-w-sm rounded-2xl bg-[#111116] border border-emerald-500/40 p-5 space-y-4"
          >
            <div className="border-b border-zinc-800 pb-3">
              <span className="text-[11px] font-bold uppercase tracking-widest text-emerald-400">
                1st Innings Complete • Target {activeMatch.innings1.totalRuns + 1}
              </span>
              <h3 className="text-base font-bold text-white mt-0.5">
                2nd Innings Opening Players
              </h3>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-zinc-400 block">
                Striker ({bowlingTeam.name})
              </label>
              <select
                value={inn2StrikerId}
                onChange={(e) => setInn2StrikerId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white outline-none"
              >
                {bowlingTeam.players.map((p) => (
                  <option key={`i2s-${p.id}`} value={p.id}>
                    {p.name}
                    {p.isCommon ? ' (Common)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-zinc-400 block">
                Non-Striker ({bowlingTeam.name})
              </label>
              <select
                value={inn2NonStrikerId}
                onChange={(e) => setInn2NonStrikerId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white outline-none"
              >
                {bowlingTeam.players
                  .filter((p) => p.id !== inn2StrikerId || bowlingTeam.players.length === 1)
                  .map((p) => (
                    <option key={`i2ns-${p.id}`} value={p.id}>
                      {p.name}
                      {p.isCommon ? ' (Common)' : ''}
                    </option>
                  ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-zinc-400 block">
                Opening Bowler ({battingTeam.name})
              </label>
              <select
                value={inn2BowlerId}
                onChange={(e) => setInn2BowlerId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white outline-none"
              >
                {battingTeam.players.map((p) => (
                  <option key={`i2b-${p.id}`} value={p.id}>
                    {p.name}
                    {p.isCommon ? ' (Common)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowInn2Modal(false)}
                className="flex-1 py-2.5 rounded-xl bg-zinc-900 text-zinc-400 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-bold"
              >
                Start 2nd Innings
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
