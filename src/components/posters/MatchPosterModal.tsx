import React, { useState, useRef } from 'react';
import { Match, Player } from '../../types/cricket';
import { StatisticsCalculator } from '../../engine/statisticsCalculator';
import { ExportService } from '../../services/exportService';
import html2canvas from 'html2canvas';
import {
  Trophy,
  Award,
  Download,
  Share2,
  X,
  Sparkles,
  Zap,
  Target,
  Flame,
  Check
} from 'lucide-react';

interface MatchPosterModalProps {
  isOpen: boolean;
  onClose: () => void;
  match: Match;
}

export const MatchPosterModal: React.FC<MatchPosterModalProps> = ({
  isOpen,
  onClose,
  match
}) => {
  const [posterType, setPosterType] = useState<'potm' | 'winner'>('winner');
  const [aspectRatio, setAspectRatio] = useState<'story' | 'square'>('square');
  const [isExporting, setIsExporting] = useState(false);
  const [copied, setCopied] = useState(false);
  const posterRef = useRef<HTMLDivElement>(null);

  if (!isOpen) return null;

  const inn1 = match.innings1;
  const inn2 = match.innings2;

  const team1 = inn1.battingTeamId === match.teamA.id ? match.teamA : match.teamB;
  const team2 = inn1.battingTeamId === match.teamA.id ? match.teamB : match.teamA;

  // Find Player of the Match based on points (Runs * 1 + Wickets * 25 + Fours * 2 + Sixes * 3)
  const allStats = Object.values(StatisticsCalculator.calculateAggregatedStats(match));
  const sortedPerformers = [...allStats].sort((a, b) => {
    const pointsA = a.runs * 1 + a.wickets * 25 + a.fours * 2 + a.sixes * 3;
    const pointsB = b.runs * 1 + b.wickets * 25 + b.fours * 2 + b.sixes * 3;
    return pointsB - pointsA;
  });

  const topPerformer = sortedPerformers[0] || {
    playerId: 'p1',
    playerName: 'Star Player',
    teamName: team1.name,
    runs: 68,
    ballsFaced: 36,
    strikeRate: 188.8,
    fours: 6,
    sixes: 4,
    wickets: 2,
    runsConceded: 18,
    overs: '3.0',
    economy: 6.0,
    bestBowlingFigures: '2/18'
  };

  const handleDownloadImage = async () => {
    if (!posterRef.current) return;
    try {
      setIsExporting(true);
      const canvas = await html2canvas(posterRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#0A0D14'
      });
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `SKYHIGH_${posterType.toUpperCase()}_${match.id}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err: any) {
      alert(`Export failed: ${err.message}`);
    } finally {
      setIsExporting(false);
    }
  };

  const handleWhatsApp = () => {
    const url = ExportService.getWhatsAppShareUrl(match);
    window.open(url, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-lg rounded-3xl bg-[#121622] border border-[#232B3B] p-5 space-y-4 shadow-2xl my-6">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[#232B3B] pb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400" />
            <h3 className="text-base font-extrabold text-white">Social Media Poster Generator</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg bg-[#181E2E] text-gray-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Poster Type & Ratio Toggles */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Poster Mode */}
          <div className="flex items-center gap-1 bg-[#181E2E] p-1 rounded-xl border border-[#232B3B]">
            <button
              onClick={() => setPosterType('winner')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                posterType === 'winner'
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              🏆 Match Result
            </button>
            <button
              onClick={() => setPosterType('potm')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                posterType === 'potm'
                  ? 'bg-amber-500 text-black shadow-sm'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              ⭐ Player of the Match
            </button>
          </div>

          {/* Aspect Ratio */}
          <div className="flex items-center gap-1 bg-[#181E2E] p-1 rounded-xl border border-[#232B3B]">
            <button
              onClick={() => setAspectRatio('square')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                aspectRatio === 'square'
                  ? 'bg-[#232B3B] text-primary'
                  : 'text-gray-400'
              }`}
            >
              1:1 Post
            </button>
            <button
              onClick={() => setAspectRatio('story')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                aspectRatio === 'story'
                  ? 'bg-[#232B3B] text-primary'
                  : 'text-gray-400'
              }`}
            >
              9:16 Story
            </button>
          </div>
        </div>

        {/* Printable Poster Area */}
        <div className="flex justify-center p-2 bg-[#0A0D14]/60 rounded-2xl border border-[#232B3B]">
          <div
            ref={posterRef}
            className={`w-full overflow-hidden rounded-2xl bg-gradient-to-b from-[#121622] via-[#0A0D14] to-[#0A0D14] border-2 border-primary/40 p-6 flex flex-col justify-between relative shadow-2xl ${
              aspectRatio === 'story' ? 'min-h-[560px]' : 'min-h-[440px]'
            }`}
          >
            {/* Background Glows */}
            <div className="absolute -top-16 -right-16 w-48 h-48 bg-primary/20 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-16 -left-16 w-48 h-48 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />

            {/* Poster Header */}
            <div className="relative z-10 flex items-center justify-between border-b border-primary/20 pb-3">
              <div className="flex items-center gap-2">
                <span className="text-xl">🏏</span>
                <div>
                  <h4 className="font-extrabold text-sm tracking-widest text-primary font-display">
                    SKYHIGH CRICKET
                  </h4>
                  <p className="text-[9px] text-gray-400 tracking-wider">
                    EVERY BALL. EVERY RUN. EVERY MOMENT.
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-surface-elevated border border-primary/30 text-primary-light font-bold">
                {match.format} ({match.type})
              </span>
            </div>

            {/* POSTER BODY: MATCH WINNER */}
            {posterType === 'winner' && (
              <div className="relative z-10 my-auto py-4 space-y-5 text-center">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-bold uppercase tracking-wider">
                  <Trophy className="w-3.5 h-3.5 text-amber-400" />
                  <span>Match Result</span>
                </div>

                {/* Big Result Text */}
                <h2 className="text-xl md:text-2xl font-black text-white font-display leading-tight px-2">
                  {match.result?.summary || 'MATCH IN PROGRESS'}
                </h2>

                {/* Score Strip */}
                <div className="p-4 rounded-2xl bg-[#0A0D14]/90 border border-primary/30 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-gray-200">{team1.name}</span>
                    <span className="font-mono text-base font-extrabold text-white">
                      {inn1.totalRuns}/{inn1.totalWickets}{' '}
                      <span className="text-xs text-gray-400">({inn1.oversFormatted} ov)</span>
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-[#232B3B]">
                    <span className="font-bold text-sm text-gray-200">{team2.name}</span>
                    <span className="font-mono text-base font-extrabold text-primary">
                      {inn2
                        ? `${inn2.totalRuns}/${inn2.totalWickets} (${inn2.oversFormatted} ov)`
                        : 'Yet to bat'}
                    </span>
                  </div>
                </div>

                {/* Top Performer Ribbon */}
                <div className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-surface-elevated/40 border border-primary/20 text-gray-300">
                  <span>Top Performer: <strong className="text-white">{topPerformer.playerName}</strong></span>
                  <span className="font-mono text-primary font-bold">
                    {topPerformer.runs > 0 ? `${topPerformer.runs} runs` : ''}
                    {topPerformer.runs > 0 && topPerformer.wickets > 0 ? ' & ' : ''}
                    {topPerformer.wickets > 0 ? `${topPerformer.wickets} wkts` : ''}
                  </span>
                </div>
              </div>
            )}

            {/* POSTER BODY: PLAYER OF THE MATCH */}
            {posterType === 'potm' && (
              <div className="relative z-10 my-auto py-4 space-y-4 text-center">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500 text-black text-xs font-black uppercase tracking-wider shadow-lg">
                  <Award className="w-4 h-4" />
                  <span>Player of the Match</span>
                </div>

                <div>
                  <h2 className="text-2xl md:text-3xl font-black text-white font-display">
                    {topPerformer.playerName}
                  </h2>
                  <p className="text-xs text-amber-400 font-semibold">{topPerformer.teamName}</p>
                </div>

                {/* Performance Stats Cards */}
                <div className="grid grid-cols-2 gap-3 text-center">
                  <div className="p-3.5 rounded-2xl bg-[#0A0D14]/90 border border-primary/30">
                    <p className="text-[10px] text-gray-400 uppercase font-semibold">Batting</p>
                    <p className="text-2xl font-black font-mono text-white mt-0.5">
                      {topPerformer.runs}
                      <span className="text-xs text-gray-400 font-normal">
                        ({topPerformer.ballsFaced}b)
                      </span>
                    </p>
                    <p className="text-[11px] text-primary font-mono mt-0.5">
                      SR: {topPerformer.strikeRate} • {topPerformer.fours}x4 • {topPerformer.sixes}x6
                    </p>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-[#0A0D14]/90 border border-amber-500/30">
                    <p className="text-[10px] text-gray-400 uppercase font-semibold">Bowling</p>
                    <p className="text-2xl font-black font-mono text-amber-400 mt-0.5">
                      {topPerformer.wickets}
                      <span className="text-xs text-gray-400 font-normal">
                        /{topPerformer.runsConceded}
                      </span>
                    </p>
                    <p className="text-[11px] text-gray-300 font-mono mt-0.5">
                      {topPerformer.overs} ov • Econ: {topPerformer.economy?.toFixed(2) || '0.0'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Poster Footer */}
            <div className="relative z-10 pt-3 border-t border-primary/20 flex items-center justify-between text-[10px] text-gray-400">
              <span className="truncate max-w-[200px]">
                {match.venue} • {match.date}
              </span>
              <span className="font-bold text-primary">skyhighcricket.com</span>
            </div>
          </div>
        </div>

        {/* Modal Actions */}
        <div className="flex items-center justify-between gap-3 pt-2">
          <button
            onClick={handleWhatsApp}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-surface-elevated hover:bg-primary-hover border border-primary/40 text-primary-light text-xs font-bold transition-colors"
          >
            <Share2 className="w-3.5 h-3.5 text-primary" />
            <span>WhatsApp Text</span>
          </button>

          <button
            onClick={handleDownloadImage}
            disabled={isExporting}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-primary to-amber-400 hover:from-primary hover:to-amber-300 text-white font-bold text-xs shadow-lg transition-transform active:scale-95"
          >
            <Download className="w-4 h-4 fill-black" />
            <span>{isExporting ? 'Generating...' : 'Download High-Res PNG'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
