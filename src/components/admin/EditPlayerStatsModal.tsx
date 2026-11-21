import React, { useState } from 'react';
import { Player, PlayerCareerStats } from '../../types/cricket';
import { X, Save, BarChart3, RotateCcw, Sparkles } from 'lucide-react';

interface EditPlayerStatsModalProps {
  player: Player;
  currentStats: PlayerCareerStats;
  isOpen: boolean;
  onClose: () => void;
  onSave: (playerId: string, customStats: Partial<PlayerCareerStats>) => Promise<void>;
}

export const EditPlayerStatsModal: React.FC<EditPlayerStatsModalProps> = ({
  player,
  currentStats,
  isOpen,
  onClose,
  onSave
}) => {
  const [matches, setMatches] = useState<number>(currentStats.matches);
  const [runs, setRuns] = useState<number>(currentStats.runs);
  const [balls, setBalls] = useState<number>(currentStats.balls);
  const [fours, setFours] = useState<number>(currentStats.fours);
  const [sixes, setSixes] = useState<number>(currentStats.sixes);
  const [highest, setHighest] = useState<number>(currentStats.highest);
  const [wickets, setWickets] = useState<number>(currentStats.wickets);
  const [runsConceded, setRunsConceded] = useState<number>(currentStats.runsConceded);
  const [legalBalls, setLegalBalls] = useState<number>(currentStats.legalBalls);
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  // Real-time computed metrics
  const strikeRate = balls > 0 ? ((runs / balls) * 100).toFixed(1) : '0.0';
  const battingAvg = matches > 0 ? (runs / matches).toFixed(1) : '0.0';
  const oversBowled = (Math.floor(legalBalls / 6) + (legalBalls % 6) / 10).toFixed(1);
  const bowlingEconomy =
    legalBalls > 0 ? ((runsConceded / legalBalls) * 6).toFixed(2) : '0.00';

  const handleReset = () => {
    setMatches(0);
    setRuns(0);
    setBalls(0);
    setFours(0);
    setSixes(0);
    setHighest(0);
    setWickets(0);
    setRunsConceded(0);
    setLegalBalls(0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      await onSave(player.id, {
        matches: Number(matches),
        runs: Number(runs),
        balls: Number(balls),
        fours: Number(fours),
        sixes: Number(sixes),
        highest: Number(highest),
        wickets: Number(wickets),
        runsConceded: Number(runsConceded),
        legalBalls: Number(legalBalls)
      });
      onClose();
    } catch (err: any) {
      alert(`Failed to save player stats: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="relative w-full max-w-lg bg-[#121622] border border-primary/30 rounded-3xl p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between border-b border-[#232B3B] pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-surface-elevated/60 border border-primary/40 text-primary">
              <BarChart3 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-white">Admin: Override Career Statistics</h3>
              <p className="text-[11px] text-gray-400">
                Adjust record stats for <span className="text-primary font-bold">{player.name}</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#181E2E] border border-[#232B3B] text-gray-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live Metrics Preview Banner */}
        <div className="grid grid-cols-4 gap-2 p-3 rounded-2xl bg-[#181E2E] border border-[#232B3B] text-center font-mono">
          <div>
            <p className="text-[10px] text-gray-400 font-sans">Batting Avg</p>
            <p className="text-xs font-bold text-primary">{battingAvg}</p>
          </div>
          <div>
            <p className="text-[10px] text-gray-400 font-sans">Strike Rate</p>
            <p className="text-xs font-bold text-primary">{strikeRate}</p>
          </div>
          <div>
            <p className="text-[10px] text-gray-400 font-sans">Overs Bowled</p>
            <p className="text-xs font-bold text-amber-400">{oversBowled} ov</p>
          </div>
          <div>
            <p className="text-[10px] text-gray-400 font-sans">Economy</p>
            <p className="text-xs font-bold text-amber-400">{bowlingEconomy}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-primary uppercase tracking-wider">
              Batting Statistics
            </h4>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-gray-300 mb-1">Matches</label>
                <input
                  type="number"
                  min={0}
                  value={matches}
                  onChange={(e) => setMatches(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3 py-2 rounded-xl bg-[#181E2E] border border-[#232B3B] text-white text-xs outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-gray-300 mb-1">Total Runs</label>
                <input
                  type="number"
                  min={0}
                  value={runs}
                  onChange={(e) => setRuns(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3 py-2 rounded-xl bg-[#181E2E] border border-[#232B3B] text-white text-xs outline-none font-bold text-primary"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-gray-300 mb-1">Highest Score</label>
                <input
                  type="number"
                  min={0}
                  value={highest}
                  onChange={(e) => setHighest(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3 py-2 rounded-xl bg-[#181E2E] border border-[#232B3B] text-white text-xs outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-gray-300 mb-1">Balls Faced</label>
                <input
                  type="number"
                  min={0}
                  value={balls}
                  onChange={(e) => setBalls(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3 py-2 rounded-xl bg-[#181E2E] border border-[#232B3B] text-white text-xs outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-gray-300 mb-1">4s</label>
                <input
                  type="number"
                  min={0}
                  value={fours}
                  onChange={(e) => setFours(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3 py-2 rounded-xl bg-[#181E2E] border border-[#232B3B] text-white text-xs outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-gray-300 mb-1">6s</label>
                <input
                  type="number"
                  min={0}
                  value={sixes}
                  onChange={(e) => setSixes(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3 py-2 rounded-xl bg-[#181E2E] border border-[#232B3B] text-white text-xs outline-none"
                />
              </div>
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-[#232B3B]">
            <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider">
              Bowling Statistics
            </h4>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-gray-300 mb-1">Wickets</label>
                <input
                  type="number"
                  min={0}
                  value={wickets}
                  onChange={(e) => setWickets(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3 py-2 rounded-xl bg-[#181E2E] border border-[#232B3B] text-white text-xs outline-none font-bold text-amber-400"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-gray-300 mb-1">Legal Balls</label>
                <input
                  type="number"
                  min={0}
                  value={legalBalls}
                  onChange={(e) => setLegalBalls(Math.max(0, Number(e.target.value)))}
                  placeholder="e.g. 24 balls = 4 ov"
                  className="w-full px-3 py-2 rounded-xl bg-[#181E2E] border border-[#232B3B] text-white text-xs outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-gray-300 mb-1">Runs Conceded</label>
                <input
                  type="number"
                  min={0}
                  value={runsConceded}
                  onChange={(e) => setRunsConceded(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3 py-2 rounded-xl bg-[#181E2E] border border-[#232B3B] text-white text-xs outline-none"
                />
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-[#232B3B] flex items-center justify-between">
            <button
              type="button"
              onClick={handleReset}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#181E2E] text-gray-400 hover:text-white text-xs"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Zero Out</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="px-4 py-2 rounded-xl bg-[#181E2E] hover:bg-[#1A3123] text-gray-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-primary to-primary hover:from-primary hover:to-primary text-white font-bold text-xs shadow-md shadow-surface-elevated/40"
              >
                <Save className="w-3.5 h-3.5 text-black" />
                <span>{saving ? 'Saving...' : 'Save Player Stats'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

