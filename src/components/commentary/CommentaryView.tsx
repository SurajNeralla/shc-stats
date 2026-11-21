import React, { useState, useMemo } from 'react';
import { Match, BallEvent, OverSummary } from '../../types/cricket';
import { useCricket } from '../../context/CricketContext';
import { CommentaryEditorModal } from './CommentaryEditorModal';
import { JokerBadge } from '../common/JokerBadge';
import {
  MessageSquare,
  Search,
  Filter,
  ArrowUpDown,
  Radio,
  Edit2,
  Award
} from 'lucide-react';

interface CommentaryViewProps {
  match: Match;
  isReadOnly?: boolean;
}

export const CommentaryView: React.FC<CommentaryViewProps> = ({ match, isReadOnly = false }) => {
  const { editBall } = useCricket();

  // Filter States
  const [selectedInnings, setSelectedInnings] = useState<0 | 1 | 2>(0); // 0 = All
  const [selectedOutcome, setSelectedOutcome] = useState<string>('all'); // all, wickets, boundaries, extras, dots
  const [selectedOver, setSelectedOver] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isNewestFirst, setIsNewestFirst] = useState(true);

  // Modal State for editing
  const [editingBall, setEditingBall] = useState<BallEvent | null>(null);

  // Player Names Map
  const playerNames: Record<string, string> = useMemo(() => {
    const map: Record<string, string> = {};
    for (const p of [...match.teamA.players, ...match.teamB.players]) {
      map[p.id] = p.name;
    }
    return map;
  }, [match.teamA, match.teamB]);

  // Available Overs in match
  const availableOvers = useMemo(() => {
    const overs = new Set<number>();
    match.ballEvents.forEach((b) => overs.add(b.overNumber));
    return Array.from(overs).sort((a, b) => a - b);
  }, [match.ballEvents]);

  // Combined Over Summaries map keyed by `${inningsNumber}_${overNumber}`
  const overSummariesMap = useMemo(() => {
    const map: Record<string, OverSummary> = {};
    if (match.innings1?.oversSummaries) {
      match.innings1.oversSummaries.forEach((s) => {
        map[`1_${s.overNumber}`] = s;
      });
    }
    if (match.innings2?.oversSummaries) {
      match.innings2.oversSummaries.forEach((s) => {
        map[`2_${s.overNumber}`] = s;
      });
    }
    return map;
  }, [match.innings1, match.innings2]);

  // Filter and sort events
  const filteredEvents = useMemo(() => {
    return match.ballEvents.filter((b) => {
      // Innings filter
      if (selectedInnings !== 0 && b.inningsNumber !== selectedInnings) {
        return false;
      }

      // Outcome filter
      if (selectedOutcome === 'wickets' && !b.isWicket) return false;
      if (selectedOutcome === 'boundaries' && !b.isBoundaryFour && !b.isBoundarySix) return false;
      if (selectedOutcome === 'extras' && b.extraType === 'none') return false;
      if (selectedOutcome === 'dots' && (b.totalRuns > 0 || b.isWicket)) return false;

      // Over filter
      if (selectedOver !== 'all' && b.overNumber !== Number(selectedOver)) {
        return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const striker = (playerNames[b.strikerId] || '').toLowerCase();
        const bowler = (playerNames[b.bowlerId] || '').toLowerCase();
        const text = (b.commentaryText || '').toLowerCase();
        const result = (b.deliveryResult || '').toLowerCase();

        if (
          !striker.includes(q) &&
          !bowler.includes(q) &&
          !text.includes(q) &&
          !result.includes(q)
        ) {
          return false;
        }
      }

      return true;
    });
  }, [
    match.ballEvents,
    selectedInnings,
    selectedOutcome,
    selectedOver,
    searchQuery,
    playerNames
  ]);

  const displayEvents = useMemo(() => {
    const list = [...filteredEvents];
    return isNewestFirst ? list.reverse() : list;
  }, [filteredEvents, isNewestFirst]);

  // Helper to format badge styles
  const getBadgeStyle = (b: BallEvent) => {
    if (b.isWicket) {
      return 'bg-red-600 text-white border-red-500 font-black shadow-sm shadow-red-900/50';
    }
    if (b.isBoundarySix) {
      return 'bg-purple-600 text-white border-purple-400 font-black shadow-sm shadow-purple-900/50';
    }
    if (b.isBoundaryFour) {
      return 'bg-primary text-white border-primary font-extrabold shadow-sm shadow-primary-hover/50';
    }
    if (b.extraType !== 'none') {
      return 'bg-amber-500/20 text-amber-300 border-amber-500/50 font-bold';
    }
    if (b.batterRuns === 0) {
      return 'bg-[#181E2E] text-gray-400 border-[#232B3B] font-semibold';
    }
    return 'bg-[#162C20] text-primary-light border-[#232B3B] font-bold';
  };

  const handleSaveCommentary = (ballId: string, updates: Partial<BallEvent>) => {
    editBall(ballId, updates);
  };

  return (
    <div className="space-y-4 max-w-4xl mx-auto pb-12">
      {/* Header Banner */}
      <div className="p-4 rounded-3xl bg-gradient-to-r from-[#121622] via-[#151B28] to-[#0A0D14] border border-[#232B3B] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-primary/20 border border-primary/40 flex items-center justify-center text-primary shadow-md">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-extrabold text-white tracking-wide">
                Live Ball-by-Ball Commentary
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-surface-elevated border border-primary/40 text-primary font-mono text-[10px] font-bold animate-pulse">
                CRICBUZZ FEED
              </span>
            </div>
            <p className="text-xs text-gray-400">
              Instant narrative broadcasts linked directly to the cricket scoring engine
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={() => setIsNewestFirst(!isNewestFirst)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#181E2E] hover:bg-[#1A3123] border border-[#232B3B] text-gray-200 text-xs font-semibold transition-colors"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-primary" />
            <span>{isNewestFirst ? 'Newest First' : 'Oldest First'}</span>
          </button>
          <span className="px-3 py-1.5 rounded-xl bg-surface-elevated/80 border border-primary/30 text-primary text-xs font-mono font-bold">
            {filteredEvents.length} Balls
          </span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-3.5 rounded-2xl bg-[#121622] border border-[#232B3B] space-y-3 shadow-md">
        {/* Top Controls: Innings Tabs & Search */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          {/* Innings Tabs */}
          <div className="flex items-center gap-1 bg-[#181E2E] p-1 rounded-xl border border-[#232B3B]">
            <button
              onClick={() => setSelectedInnings(0)}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                selectedInnings === 0
                  ? 'bg-primary text-black shadow-sm'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              All Innings
            </button>
            <button
              onClick={() => setSelectedInnings(1)}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                selectedInnings === 1
                  ? 'bg-primary text-black shadow-sm'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              1st Innings
            </button>
            <button
              onClick={() => setSelectedInnings(2)}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                selectedInnings === 2
                  ? 'bg-primary text-black shadow-sm'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              2nd Innings
            </button>
          </div>

          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by batter, bowler, or commentary keywords..."
              className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-[#181E2E] border border-[#232B3B] text-white text-xs outline-none focus:border-primary placeholder-gray-500"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white text-xs"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Bottom Filter Chips: Outcome & Over */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#232B3B]/60">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-gray-400 flex items-center gap-1 mr-1">
              <Filter className="w-3 h-3 text-primary" />
              Outcome:
            </span>
            {[
              { id: 'all', label: 'All' },
              { id: 'wickets', label: 'Wickets 🔴' },
              { id: 'boundaries', label: 'Boundaries 🟣' },
              { id: 'extras', label: 'Extras 🟡' },
              { id: 'dots', label: 'Dots ⚪' }
            ].map((o) => (
              <button
                key={o.id}
                onClick={() => setSelectedOutcome(o.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                  selectedOutcome === o.id
                    ? 'bg-surface-elevated border border-primary/50 text-primary-light'
                    : 'bg-[#181E2E] text-gray-400 hover:text-white border border-transparent'
                }`}
              >
                {o.label}
              </button>
            ))}
          </div>

          {/* Over Dropdown */}
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-[11px] font-semibold text-gray-400">Over:</span>
            <select
              value={selectedOver}
              onChange={(e) => setSelectedOver(e.target.value)}
              className="px-2.5 py-1 rounded-lg bg-[#181E2E] border border-[#232B3B] text-gray-200 text-xs outline-none cursor-pointer"
            >
              <option value="all">All Overs</option>
              {availableOvers.map((ov) => (
                <option key={ov} value={ov}>
                  Over {ov + 1}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main Commentary Stream */}
      <div className="space-y-3">
        {displayEvents.length === 0 ? (
          <div className="p-12 text-center rounded-3xl bg-[#121622] border border-[#232B3B] space-y-2">
            <Radio className="w-8 h-8 text-gray-600 mx-auto" />
            <p className="text-gray-300 font-bold text-sm">No Commentary Deliveries Found</p>
            <p className="text-gray-500 text-xs">
              {match.ballEvents.length === 0
                ? 'Commentary will start streaming once the first ball is bowled.'
                : 'No delivery matched your current search and filter criteria.'}
            </p>
          </div>
        ) : (
          displayEvents.map((b) => {
            const strikerName = playerNames[b.strikerId] || 'Striker';
            const bowlerName = playerNames[b.bowlerId] || 'Bowler';
            const isStrikerJoker = match.jokerPlayerIds?.includes(b.strikerId);
            const isBowlerJoker = match.jokerPlayerIds?.includes(b.bowlerId);

            const resultText =
              b.deliveryResult || (b.isWicket ? 'WICKET' : `${b.totalRuns} RUNS`);

            // Over summary insertion check
            const overKey = `${b.inningsNumber}_${b.overNumber}`;
            const overSummary = overSummariesMap[overKey];
            const isLastBallOfOverInEvents =
              b.isLegalDelivery && (b.deliveryNumber === 6 || b.ballInOverCount >= 6);

            return (
              <React.Fragment key={b.id}>
                {/* Cricbuzz Delivery Card */}
                <div
                  className={`p-4 rounded-2xl bg-[#121622] border transition-all ${
                    b.isWicket
                      ? 'border-red-500/40 bg-gradient-to-r from-red-950/20 via-[#121622] to-[#121622]'
                      : b.isBoundarySix
                      ? 'border-purple-500/40 bg-gradient-to-r from-purple-950/20 via-[#121622] to-[#121622]'
                      : b.isBoundaryFour
                      ? 'border-primary/40 bg-gradient-to-r from-surface-elevated/20 via-[#121622] to-[#121622]'
                      : 'border-[#232B3B] hover:border-[#274433]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    {/* Left: Ball Number and Result Pill */}
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-sm font-black text-gray-300 tracking-tight">
                        {b.overNumber}.{b.deliveryNumber}
                      </span>

                      <span
                        className={`px-2.5 py-0.5 rounded-lg text-xs tracking-wider uppercase ${getBadgeStyle(
                          b
                        )}`}
                      >
                        {resultText}
                      </span>

                      {b.isFreeHit && (
                        <span className="px-2 py-0.5 rounded bg-amber-500 text-black text-[10px] font-black tracking-wider uppercase animate-pulse">
                          FREE HIT
                        </span>
                      )}
                    </div>

                    {/* Right: Score after delivery & Edit Button */}
                    <div className="flex items-center gap-2 text-xs">
                      {b.scoreAfterDelivery && (
                        <span className="font-mono font-bold text-gray-300 px-2 py-0.5 rounded bg-[#181E2E] border border-[#232B3B]">
                          Score: <strong className="text-white">{b.scoreAfterDelivery}</strong>
                        </span>
                      )}

                      {!isReadOnly && (
                        <button
                          onClick={() => setEditingBall(b)}
                          className="p-1 rounded-lg bg-[#181E2E] hover:bg-[#1A3123] text-gray-400 hover:text-white border border-[#232B3B] transition-colors"
                          title="Edit Commentary & Details"
                        >
                          <Edit2 className="w-3 h-3 text-amber-400" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Players Context Line */}
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-gray-400 border-b border-[#232B3B]/60 pb-1.5">
                    <span className="font-bold text-white flex items-center gap-1">
                      {strikerName}
                      {isStrikerJoker && <JokerBadge size="xs" />}
                    </span>
                    <span className="text-gray-500">to</span>
                    <span className="font-bold text-gray-200 flex items-center gap-1">
                      {bowlerName}
                      {isBowlerJoker && <JokerBadge size="xs" />}
                    </span>

                    {b.extraType !== 'none' && (
                      <span className="ml-auto font-mono text-[10px] text-amber-400 bg-amber-950/60 px-2 py-0.5 rounded border border-amber-500/20">
                        {b.extraType.toUpperCase()} ({b.extraRuns} runs)
                      </span>
                    )}

                    {b.isWicket && b.dismissal && (
                      <span className="ml-auto font-mono text-[10px] text-red-400 bg-red-950/60 px-2 py-0.5 rounded border border-red-500/30 font-bold">
                        {b.dismissal.type.replace(/_/g, ' ').toUpperCase()}
                      </span>
                    )}
                  </div>

                  {/* Main Commentary Text */}
                  <p className="mt-2 text-xs sm:text-sm text-gray-100 font-sans leading-relaxed">
                    {b.commentaryText}
                  </p>

                  {/* Optional Delivery Meta Tags */}
                  {(b.deliveryType || b.shotType || b.shotDirection || b.fieldingAction) && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-1 text-[10px] text-gray-400 pt-1 border-t border-[#232B3B]/40">
                      {b.deliveryType && (
                        <span className="px-2 py-0.5 rounded bg-[#181E2E] border border-[#232B3B] text-gray-300">
                          Length: <strong>{b.deliveryType}</strong>
                        </span>
                      )}
                      {b.shotType && (
                        <span className="px-2 py-0.5 rounded bg-[#181E2E] border border-[#232B3B] text-primary">
                          Shot: <strong>{b.shotType}</strong>
                        </span>
                      )}
                      {b.shotDirection && (
                        <span className="px-2 py-0.5 rounded bg-[#181E2E] border border-[#232B3B] text-amber-300">
                          Direction: <strong>{b.shotDirection}</strong>
                        </span>
                      )}
                      {b.fieldingAction && (
                        <span className="px-2 py-0.5 rounded bg-[#181E2E] border border-[#232B3B] text-purple-300">
                          Fielding: <strong>{b.fieldingAction}</strong>
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Over Summary Card (Inserted after over completion) */}
                {overSummary && isLastBallOfOverInEvents && (
                  <div className="p-3.5 rounded-2xl bg-gradient-to-r from-[#181E2E] to-[#121622] border border-primary/30 shadow-lg">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#232B3B] pb-2">
                      <div className="flex items-center gap-2">
                        <Award className="w-4 h-4 text-amber-400" />
                        <span className="text-xs font-black text-white uppercase tracking-wider">
                          End of Over {overSummary.overNumber + 1}
                        </span>
                        <span className="text-[11px] text-gray-400">
                          • {overSummary.runs} runs, {overSummary.wickets} wkts
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-xs font-mono">
                        <span className="text-gray-400">Bowler:</span>
                        <strong className="text-primary">{overSummary.bowlerName}</strong>
                        <span className="text-gray-500">|</span>
                        <span className="text-gray-400">Total:</span>
                        <strong className="text-white">
                          {overSummary.cumulativeRuns}/{overSummary.cumulativeWickets}
                        </strong>
                      </div>
                    </div>

                    {/* Over Ball Sequence Tokens */}
                    <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider mr-1">
                        Sequence:
                      </span>
                      {(overSummary.overSequence || []).map((token, sIdx) => {
                        const isW = token.startsWith('W');
                        const is4 = token === '4';
                        const is6 = token === '6';
                        return (
                          <span
                            key={sIdx}
                            className={`w-6 h-6 rounded-lg text-[11px] font-mono font-bold flex items-center justify-center border ${
                              isW
                                ? 'bg-red-600 text-white border-red-500'
                                : is6
                                ? 'bg-purple-600 text-white border-purple-500'
                                : is4
                                ? 'bg-primary text-white border-primary'
                                : token.includes('wd') || token.includes('nb')
                                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                                : token === '0'
                                ? 'bg-[#181E2E] text-gray-500 border-[#232B3B]'
                                : 'bg-[#162C20] text-gray-200 border-[#232B3B]'
                            }`}
                          >
                            {token}
                          </span>
                        );
                      })}
                    </div>

                    {/* Over Summary Commentary Sentence */}
                    {overSummary.summaryText && (
                      <p className="mt-2 text-xs text-gray-300 font-sans italic">
                        {overSummary.summaryText}
                      </p>
                    )}
                  </div>
                )}
              </React.Fragment>
            );
          })
        )}
      </div>

      {/* Scorer Commentary Edit Modal */}
      {!isReadOnly && editingBall && (
        <CommentaryEditorModal
          isOpen={!!editingBall}
          onClose={() => setEditingBall(null)}
          ball={editingBall}
          playerNames={playerNames}
          fieldingPlayers={
            editingBall.inningsNumber === 1 ? match.teamB.players : match.teamA.players
          }
          jokerPlayerIds={match.jokerPlayerIds}
          onSave={handleSaveCommentary}
        />
      )}
    </div>
  );
};
