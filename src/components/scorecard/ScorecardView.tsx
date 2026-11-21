import React, { useState } from 'react';
import { Match, InningsState } from '../../types/cricket';
import { ExportService } from '../../services/exportService';
import { JokerBadge } from '../common/JokerBadge';
import {
  Download,
  Share2,
  FileText,
  Image as ImageIcon,
  MessageCircle,
  Trophy
} from 'lucide-react';

interface ScorecardViewProps {
  match: Match;
}

export const ScorecardView: React.FC<ScorecardViewProps> = ({ match }) => {
  const [selectedInningsNum, setSelectedInningsNum] = useState<1 | 2>(
    match.currentInningsNumber || 1
  );
  const [isExporting, setIsExporting] = useState(false);

  const inn1 = match.innings1;
  const inn2 = match.innings2;

  const currentInn: InningsState =
    selectedInningsNum === 1 ? inn1 : inn2 || inn1;

  const battingTeam =
    currentInn.battingTeamId === match.teamA.id ? match.teamA : match.teamB;
  const bowlingTeam =
    currentInn.battingTeamId === match.teamA.id ? match.teamB : match.teamA;

  const batters = Object.values(currentInn.battingStats || {});
  const bowlers = Object.values(currentInn.bowlingStats || {});

  // Players who did not bat yet
  const battedPlayerIds = new Set(batters.map((b) => b.playerId));
  const didNotBat = battingTeam.players.filter((p) => !battedPlayerIds.has(p.id));

  const handleDownloadPdf = () => {
    ExportService.generateMatchPdf(match);
  };

  const handleDownloadImage = async () => {
    try {
      setIsExporting(true);
      await ExportService.downloadElementAsImage(
        'scorecard-printable-area',
        `${match.name.replace(/\s+/g, '_')}_Scorecard`
      );
    } catch (err: any) {
      alert(`Export error: ${err.message}`);
    } finally {
      setIsExporting(false);
    }
  };

  const handleWhatsAppShare = () => {
    const url = ExportService.getWhatsAppShareUrl(match);
    window.open(url, '_blank');
  };

  return (
    <div className="space-y-4 max-w-4xl mx-auto">
      {/* Top Controls: Innings Switcher + Export actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-2xl bg-[#121622] border border-[#232B3B]">
        {/* Innings Tabs */}
        <div className="flex items-center gap-1.5 bg-[#181E2E] p-1 rounded-xl border border-[#232B3B]">
          <button
            onClick={() => setSelectedInningsNum(1)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              selectedInningsNum === 1
                ? 'bg-primary text-white shadow-sm'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            1st Innings: {inn1.totalRuns}/{inn1.totalWickets} ({inn1.oversFormatted} ov)
          </button>

          {inn2 ? (
            <button
              onClick={() => setSelectedInningsNum(2)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                selectedInningsNum === 2
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              2nd Innings: {inn2.totalRuns}/{inn2.totalWickets} ({inn2.oversFormatted} ov)
            </button>
          ) : (
            <span className="text-[11px] text-gray-500 px-2 py-1 italic">
              2nd Innings Not Started
            </span>
          )}
        </div>

        {/* Share & Download Buttons */}
        <div className="flex items-center gap-2 self-end sm:self-auto">
          <button
            onClick={handleWhatsAppShare}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-elevated/80 hover:bg-primary-hover border border-primary/40 text-primary-light text-xs font-bold transition-colors"
          >
            <MessageCircle className="w-3.5 h-3.5 text-primary" />
            <span className="hidden sm:inline">WhatsApp</span>
          </button>

          <button
            onClick={handleDownloadImage}
            disabled={isExporting}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#181E2E] hover:bg-[#1A3123] border border-[#232B3B] text-gray-200 text-xs font-bold transition-colors"
          >
            <ImageIcon className="w-3.5 h-3.5 text-amber-400" />
            <span>Image</span>
          </button>

          <button
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-primary hover:bg-primary text-black text-xs font-extrabold shadow-sm transition-colors"
          >
            <FileText className="w-3.5 h-3.5 text-black" />
            <span>PDF</span>
          </button>
        </div>
      </div>

      {/* Printable Scorecard Container */}
      <div
        id="scorecard-printable-area"
        className="p-5 md:p-6 rounded-3xl bg-[#121622] border border-[#232B3B] space-y-6 text-gray-100"
      >
        {/* Header Match Context */}
        <div className="border-b border-[#232B3B] pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl">🏏</span>
              <h2 className="text-lg font-extrabold text-white">{match.name}</h2>
            </div>
            <p className="text-xs text-gray-400 mt-0.5">
              {match.venue} • {match.date} • {match.format} ({match.type})
            </p>
          </div>

          <div className="text-right">
            <span className="text-xs px-2.5 py-1 rounded-full bg-[#181E2E] border border-[#232B3B] text-primary font-bold">
              {battingTeam.name} ({currentInn.totalRuns}/{currentInn.totalWickets},{' '}
              {currentInn.oversFormatted} ov)
            </span>
          </div>
        </div>

        {/* BATTING SCORECARD TABLE */}
        <div className="space-y-2">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-primary flex items-center gap-1.5">
            <span>Batting Scorecard</span>
          </h3>

          <div className="overflow-x-auto rounded-2xl border border-[#232B3B] bg-[#0A0D14]/60">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#181E2E] text-gray-400 font-bold text-[11px] uppercase tracking-wider border-b border-[#232B3B]">
                <tr>
                  <th className="py-2.5 px-3">Batter</th>
                  <th className="py-2.5 px-3">Dismissal</th>
                  <th className="py-2.5 px-3 text-right">R</th>
                  <th className="py-2.5 px-3 text-right">B</th>
                  <th className="py-2.5 px-3 text-right">4s</th>
                  <th className="py-2.5 px-3 text-right">6s</th>
                  <th className="py-2.5 px-3 text-right">SR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#232B3B]/60 font-sans">
                {batters.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-6 text-center text-gray-500 italic">
                      No batting records in this innings yet.
                    </td>
                  </tr>
                ) : (
                  batters.map((b) => (
                    <tr
                      key={b.playerId}
                      className="hover:bg-[#181E2E]/50 transition-colors"
                    >
                      <td className="py-2.5 px-3 font-bold text-white">
                        <span className="inline-flex items-center gap-1.5">
                          <span>{b.playerName}</span>
                          {match.jokerPlayerIds?.includes(b.playerId) && (
                            <JokerBadge size="xs" />
                          )}
                        </span>
                        {!b.isOut && (
                          <span className="text-amber-400 ml-1 font-mono font-bold">*</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-gray-400 text-[11px]">
                        {b.isOut && b.dismissal ? (
                          <span>
                            {b.dismissal.type.replace(/_/g, ' ')}
                            {b.dismissal.bowlerId &&
                              ` b ${bowlers.find((bw) => bw.playerId === b.dismissal?.bowlerId)?.playerName || ''}`}
                          </span>
                        ) : (
                          <span className="text-primary font-semibold">Not Out</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right font-extrabold font-mono text-white">
                        {b.runs}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-gray-400">
                        {b.ballsFaced}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-gray-400">
                        {b.fours}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-gray-400">
                        {b.sixes}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-primary font-semibold">
                        {b.strikeRate.toFixed(2)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Extras and Total summary strip */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs py-2 px-3 rounded-xl bg-[#181E2E] border border-[#232B3B] gap-2">
            <div className="text-gray-300">
              <strong className="text-white">Extras: </strong>
              <span className="font-mono text-amber-400 font-bold">
                {currentInn.extrasBreakdown.total}
              </span>{' '}
              <span className="text-gray-400 text-[11px]">
                (w {currentInn.extrasBreakdown.wides}, nb {currentInn.extrasBreakdown.noBalls}, b{' '}
                {currentInn.extrasBreakdown.byes}, lb {currentInn.extrasBreakdown.legByes}, p{' '}
                {currentInn.extrasBreakdown.penalties})
              </span>
            </div>

            <div className="text-gray-300">
              <strong className="text-white">Total: </strong>
              <span className="font-mono text-lg font-black text-primary">
                {currentInn.totalRuns}/{currentInn.totalWickets}
              </span>{' '}
              <span className="text-gray-400 font-mono text-xs">
                ({currentInn.oversFormatted} Overs, RR:{' '}
                {currentInn.legalDeliveries > 0
                  ? ((currentInn.totalRuns / currentInn.legalDeliveries) * 6).toFixed(2)
                  : '0.00'}
                )
              </span>
            </div>
          </div>

          {/* Did Not Bat */}
          {didNotBat.length > 0 && (
            <div className="text-[11px] text-gray-400 pt-1">
              <span className="font-bold text-gray-300">Did Not Bat: </span>
              {didNotBat.map((p, i) => (
                <span key={p.id} className="inline-flex items-center gap-1">
                  <span>{p.name}</span>
                  {match.jokerPlayerIds?.includes(p.id) && <JokerBadge size="xs" />}
                  {i < didNotBat.length - 1 ? <span className="mr-1">,</span> : ''}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* FALL OF WICKETS */}
        {currentInn.fallOfWickets.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-400">
              Fall of Wickets
            </h3>
            <div className="flex items-center gap-2 overflow-x-auto py-1">
              {currentInn.fallOfWickets.map((fow) => (
                <div
                  key={fow.wicketNumber}
                  className="px-3 py-1.5 rounded-xl bg-[#181E2E] border border-[#232B3B] text-xs font-mono shrink-0"
                >
                  <span className="text-red-400 font-bold">
                    {fow.teamRuns}/{fow.wicketNumber}
                  </span>{' '}
                  <span className="text-gray-400 text-[11px]">
                    ({fow.dismissedPlayerName}, {fow.overs} ov)
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* BOWLING SCORECARD TABLE */}
        <div className="space-y-2 pt-2">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
            <span>Bowling Scorecard</span>
          </h3>

          <div className="overflow-x-auto rounded-2xl border border-[#232B3B] bg-[#0A0D14]/60">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#181E2E] text-gray-400 font-bold text-[11px] uppercase tracking-wider border-b border-[#232B3B]">
                <tr>
                  <th className="py-2.5 px-3">Bowler</th>
                  <th className="py-2.5 px-3 text-right">O</th>
                  <th className="py-2.5 px-3 text-right">M</th>
                  <th className="py-2.5 px-3 text-right">R</th>
                  <th className="py-2.5 px-3 text-right">W</th>
                  <th className="py-2.5 px-3 text-right">ECON</th>
                  <th className="py-2.5 px-3 text-right">WD</th>
                  <th className="py-2.5 px-3 text-right">NB</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#232B3B]/60 font-sans">
                {bowlers.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-6 text-center text-gray-500 italic">
                      No bowling records in this innings yet.
                    </td>
                  </tr>
                ) : (
                  bowlers.map((bow) => (
                    <tr
                      key={bow.playerId}
                      className="hover:bg-[#181E2E]/50 transition-colors"
                    >
                      <td className="py-2.5 px-3 font-bold text-white">
                        <span className="inline-flex items-center gap-1.5">
                          <span>{bow.playerName}</span>
                          {match.jokerPlayerIds?.includes(bow.playerId) && (
                            <JokerBadge size="xs" />
                          )}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-gray-300">
                        {bow.overs}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-gray-400">
                        {bow.maidens}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-gray-300 font-bold">
                        {bow.runsConceded}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-amber-400 font-black">
                        {bow.wickets}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-primary font-semibold">
                        {bow.economy.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-gray-400">
                        {bow.wides}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-gray-400">
                        {bow.noBalls}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Result note in export */}
        {match.result && (
          <div className="pt-3 border-t border-[#232B3B] flex items-center justify-between text-xs text-primary-light font-bold">
            <span>Result: {match.result.summary}</span>
            <span className="text-[10px] text-gray-500">SKYHIGH CRICKET ENGINE</span>
          </div>
        )}
      </div>
    </div>
  );
};

