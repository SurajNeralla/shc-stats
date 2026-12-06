import React, { useState, useRef } from 'react';
import html2canvas from 'html2canvas';
import { Innings, Match } from '../types';
import { ArrowLeft, Share2, Download } from 'lucide-react';

interface ScorecardViewProps {
  match: Match;
  onBack: () => void;
}

interface BatterRow {
  id: string;
  name: string;
  runs: number;
  balls: number;
  isNotOut: boolean;
}

interface BowlerRow {
  id: string;
  name: string;
  wickets: number;
  runs: number;
  overs: string;
}

function buildInningsSummary(match: Match, inn: Innings) {
  const battingTeam = inn.battingTeamId === match.teamA.id ? match.teamA : match.teamB;
  const bowlingTeam = inn.bowlingTeamId === match.teamA.id ? match.teamA : match.teamB;

  const batterMap: Record<string, BatterRow> = {};
  const bowlerMap: Record<string, { id: string; name: string; wickets: number; runs: number; legalBalls: number }> = {};

  const getPlayerName = (teamPlayers: typeof battingTeam.players, id: string) =>
    teamPlayers.find((p) => p.id === id)?.name || 'Player';

  // Ensure initial crease batters appear even if 0 balls faced
  const ensureBatter = (id: string) => {
    if (!batterMap[id]) {
      batterMap[id] = {
        id,
        name: getPlayerName(battingTeam.players, id),
        runs: 0,
        balls: 0,
        isNotOut: true
      };
    }
    return batterMap[id];
  };

  inn.balls.forEach((b) => {
    const bat = ensureBatter(b.strikerId);
    if (b.extraType === 'none' || b.extraType === 'noBall') {
      bat.runs += b.runs;
    }
    if (b.isLegal) {
      bat.balls += 1;
    }
    if (b.isWicket) {
      const dismissedId = b.dismissedPlayerId || b.strikerId;
      ensureBatter(dismissedId).isNotOut = false;
    }

    if (!bowlerMap[b.bowlerId]) {
      bowlerMap[b.bowlerId] = {
        id: b.bowlerId,
        name: getPlayerName(bowlingTeam.players, b.bowlerId),
        wickets: 0,
        runs: 0,
        legalBalls: 0
      };
    }
    const bowl = bowlerMap[b.bowlerId];
    if (b.isLegal) bowl.legalBalls += 1;
    if (b.extraType !== 'bye' && b.extraType !== 'legBye') {
      bowl.runs += b.runs + b.extraRuns;
    }
    if (b.isWicket && b.dismissalType !== 'run_out') {
      bowl.wickets += 1;
    }
  });

  if (inn.balls.length > 0) {
    ensureBatter(inn.strikerId);
    ensureBatter(inn.nonStrikerId);
  }

  const batters = Object.values(batterMap).sort((a, b) => b.runs - a.runs || a.balls - b.balls);
  const bowlers: BowlerRow[] = Object.values(bowlerMap)
    .sort((a, b) => b.wickets - a.wickets || a.runs - b.runs)
    .map((bw) => ({
      id: bw.id,
      name: bw.name,
      wickets: bw.wickets,
      runs: bw.runs,
      overs:
        bw.legalBalls % 6 === 0
          ? `${Math.floor(bw.legalBalls / 6)}`
          : `${Math.floor(bw.legalBalls / 6)}.${bw.legalBalls % 6}`
    }));

  const oversText =
    inn.legalBalls % 6 === 0
      ? `${Math.floor(inn.legalBalls / 6)}`
      : `${Math.floor(inn.legalBalls / 6)}.${inn.legalBalls % 6}`;

  return {
    teamName: battingTeam.name,
    scoreText: `${inn.totalRuns}-${inn.wickets}`,
    oversText,
    batters,
    bowlers
  };
}

export const ScorecardView: React.FC<ScorecardViewProps> = ({ match, onBack }) => {
  const [sharing, setSharing] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const scorecardRef = useRef<HTMLDivElement>(null);
  const inn1Summary = buildInningsSummary(match, match.innings1);
  const inn2Summary = match.innings2 ? buildInningsSummary(match, match.innings2) : null;

  const captureScorecardBlob = async (): Promise<Blob | null> => {
    if (!scorecardRef.current) return null;
    const canvas = await html2canvas(scorecardRef.current, {
      scale: 2,
      backgroundColor: '#050507',
      useCORS: true
    });
    return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/png'));
  };

  const downloadBlob = (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${match.teamA.name}-vs-${match.teamB.name}-scorecard.png`
      .toLowerCase()
      .replace(/\s+/g, '-');
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleShareScreenshotWhatsApp = async () => {
    setSharing(true);
    setStatusMsg(null);
    try {
      const blob = await captureScorecardBlob();
      if (!blob) return;

      const fileName = `${match.teamA.name}-vs-${match.teamB.name}-scorecard.png`
        .toLowerCase()
        .replace(/\s+/g, '-');
      const file = new File([blob], fileName, { type: 'image/png' });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `${match.teamA.name} vs ${match.teamB.name} Scorecard`,
          text: match.resultText || `${match.teamA.name} vs ${match.teamB.name} Match Scorecard`
        });
      } else {
        // Desktop / unsupported browser fallback: download PNG + open WhatsApp
        downloadBlob(blob);
        setStatusMsg('Scorecard image downloaded! Attach the PNG in WhatsApp.');
        const text = `🏏 ${match.teamA.name} vs ${match.teamB.name}${match.resultText ? ` — ${match.resultText}` : ''}`;
        window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
      }
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        setStatusMsg('Could not share automatically. Try Save PNG.');
      }
    } finally {
      setSharing(false);
    }
  };

  const handleDownloadImage = async () => {
    setSharing(true);
    try {
      const blob = await captureScorecardBlob();
      if (blob) {
        downloadBlob(blob);
        setStatusMsg('Scorecard screenshot saved!');
        setTimeout(() => setStatusMsg(null), 2500);
      }
    } finally {
      setSharing(false);
    }
  };

  const renderInningsCard = (
    summary: ReturnType<typeof buildInningsSummary>,
    accent: 'indigo' | 'blue'
  ) => {
    const rowCount = Math.max(summary.batters.length, summary.bowlers.length, 4);
    const headerBg =
      accent === 'indigo'
        ? 'bg-gradient-to-r from-[#2c2564] via-[#372c7c] to-[#231d52]'
        : 'bg-gradient-to-r from-[#0e4e92] via-[#1362b5] to-[#0a3c73]';

    return (
      <div className="overflow-hidden border border-indigo-900/60 bg-gradient-to-b from-[#17163b] to-[#11102a] shadow-2xl">
        {/* Broadcast Header Bar */}
        <div className={`px-4 py-2.5 flex items-center justify-between ${headerBg} border-b border-white/15`}>
          <div className="flex items-center gap-2">
            <span className="text-base">🏏</span>
            <span className="text-lg font-extrabold tracking-wide text-white uppercase">
              {summary.teamName}
            </span>
          </div>
          <div className="flex items-baseline gap-4">
            <span className="text-xs font-bold tracking-wider text-white/85 uppercase">
              {summary.oversText} OVERS
            </span>
            <span className="text-2xl font-extrabold text-white tracking-tight">
              {summary.scoreText}
            </span>
          </div>
        </div>

        {/* Side-by-Side Batters & Bowlers Grid */}
        <div className="divide-y divide-indigo-500/20">
          {Array.from({ length: rowCount }).map((_, idx) => {
            const bat = summary.batters[idx];
            const bowl = summary.bowlers[idx];
            return (
              <div
                key={idx}
                className="grid grid-cols-2 divide-x divide-indigo-500/25 min-h-[42px]"
              >
                {/* Left: Batter */}
                <div className="px-4 py-2 flex items-center justify-between gap-2">
                  {bat ? (
                    <>
                      <span className="text-xs sm:text-sm font-bold text-white uppercase tracking-wide truncate">
                        {bat.name}
                      </span>
                      <div className="flex items-baseline gap-2 shrink-0">
                        <span className="text-base sm:text-lg font-extrabold text-white">
                          {bat.runs}
                          {bat.isNotOut ? <sup className="text-xs ml-0.5">*</sup> : null}
                        </span>
                        <span className="text-[11px] font-medium text-indigo-200/80 w-5 text-right">
                          {bat.balls}
                        </span>
                      </div>
                    </>
                  ) : null}
                </div>

                {/* Right: Bowler */}
                <div className="px-4 py-2 flex items-center justify-between gap-2">
                  {bowl ? (
                    <>
                      <span className="text-xs sm:text-sm font-bold text-white uppercase tracking-wide truncate">
                        {bowl.name}
                      </span>
                      <div className="flex items-baseline gap-2.5 shrink-0">
                        <span className="text-base sm:text-lg font-extrabold text-white">
                          {bowl.wickets}-{bowl.runs}
                        </span>
                        <span className="text-[11px] font-medium text-indigo-200/80 w-6 text-right">
                          {bowl.overs}
                        </span>
                      </div>
                    </>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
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
          <span>Back to Match</span>
        </button>
        <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-zinc-900 border border-zinc-800 text-zinc-300">
          Match Scorecard
        </span>
      </div>

      {/* Broadcast Match Summary Card */}
      <div
        ref={scorecardRef}
        className="rounded-xl overflow-hidden border border-indigo-800/60 shadow-2xl"
      >
        {/* Innings 1 */}
        {renderInningsCard(inn1Summary, 'indigo')}

        {/* Innings 2 */}
        {inn2Summary && renderInningsCard(inn2Summary, 'blue')}

        {/* Bottom Result Strip */}
        <div className="bg-gradient-to-r from-[#45caff] to-[#38bdf8] px-4 py-2.5 text-center">
          <p className="text-xs sm:text-sm font-extrabold text-[#061326] uppercase tracking-wider">
            {match.resultText ||
              (match.status === 'live'
                ? `${match.teamA.name} VS ${match.teamB.name} • LIVE`
                : 'MATCH SUMMARY')}
          </p>
        </div>
      </div>

      {/* Share Scorecard Screenshot via WhatsApp */}
      <div className="grid grid-cols-3 gap-2">
        <button
          onClick={handleShareScreenshotWhatsApp}
          disabled={sharing}
          className="col-span-2 py-3 px-4 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-[#052e16] font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors shadow-lg disabled:opacity-60"
        >
          <Share2 className="w-4 h-4" />
          <span>{sharing ? 'Preparing SS...' : 'Send SS on WhatsApp'}</span>
        </button>
        <button
          onClick={handleDownloadImage}
          disabled={sharing}
          className="py-3 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60"
        >
          <Download className="w-4 h-4" />
          <span>Save SS</span>
        </button>
      </div>

      {statusMsg && (
        <p className="text-center text-xs text-emerald-400 font-medium">{statusMsg}</p>
      )}
    </div>
  );
};
