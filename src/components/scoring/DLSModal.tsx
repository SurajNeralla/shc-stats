import React, { useState } from 'react';
import { Match } from '../../types/cricket';
import { DLSCalculator } from '../../engine/dlsCalculator';
import { CloudRain, X, AlertCircle, ArrowRight, Check } from 'lucide-react';

interface DLSModalProps {
  isOpen: boolean;
  onClose: () => void;
  match: Match;
  onApplyDLS: (revisedOvers: number, wicketsLost: number, oversBowled: number) => void;
}

export const DLSModal: React.FC<DLSModalProps> = ({
  isOpen,
  onClose,
  match,
  onApplyDLS
}) => {
  const inn1 = match.innings1;
  const inn2 = match.innings2;

  const [revisedOvers, setRevisedOvers] = useState<number>(
    Math.max(5, Math.floor(match.settings.totalOvers * 0.75))
  );
  const [wicketsLostAtRain, setWicketsLostAtRain] = useState<number>(
    inn2 ? inn2.totalWickets : 0
  );
  const [oversBowledAtRain, setOversBowledAtRain] = useState<number>(
    inn2 ? Math.floor(inn2.legalDeliveries / 6) : 0
  );

  if (!isOpen) return null;

  const team1Runs = inn1.totalRuns;
  const team1Overs = match.settings.totalOvers;

  const calculation = DLSCalculator.calculateRevisedTarget(
    team1Runs,
    team1Overs,
    revisedOvers,
    wicketsLostAtRain,
    oversBowledAtRain
  );

  const handleApply = () => {
    onApplyDLS(revisedOvers, wicketsLostAtRain, oversBowledAtRain);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl bg-[#121622] border border-[#232B3B] p-5 space-y-4 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#232B3B] pb-3">
          <div className="flex items-center gap-2">
            <CloudRain className="w-5 h-5 text-blue-400" />
            <h3 className="text-base font-extrabold text-white">
              Duckworth-Lewis-Stern (DLS) Reviser
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg bg-[#181E2E] text-gray-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 1st Innings summary */}
        <div className="p-3 rounded-2xl bg-[#181E2E] border border-[#232B3B] text-xs space-y-1">
          <div className="flex items-center justify-between text-gray-300">
            <span>1st Innings Score:</span>
            <span className="font-mono font-bold text-white">
              {team1Runs}/{inn1.totalWickets} ({inn1.oversFormatted} ov)
            </span>
          </div>
          <div className="flex items-center justify-between text-gray-300">
            <span>Original Total Overs:</span>
            <span className="font-mono text-primary font-bold">{team1Overs} Overs</span>
          </div>
        </div>

        {/* Rain Settings Inputs */}
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              Revised Overs for 2nd Innings
            </label>
            <input
              type="number"
              min={1}
              max={team1Overs}
              value={revisedOvers}
              onChange={(e) => setRevisedOvers(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#181E2E] border border-[#232B3B] focus:border-blue-500 text-white font-mono text-sm outline-none"
            />
            <p className="text-[10px] text-gray-500 mt-1">
              Truncated overs allocated to the chasing team due to weather interruption
            </p>
          </div>

          {inn2 && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">
                  Overs Bowled at Rain
                </label>
                <input
                  type="number"
                  min={0}
                  max={revisedOvers}
                  value={oversBowledAtRain}
                  onChange={(e) => setOversBowledAtRain(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-[#181E2E] border border-[#232B3B] text-white font-mono text-xs outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">
                  Wickets Lost at Rain
                </label>
                <input
                  type="number"
                  min={0}
                  max={10}
                  value={wicketsLostAtRain}
                  onChange={(e) => setWicketsLostAtRain(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-[#181E2E] border border-[#232B3B] text-white font-mono text-xs outline-none"
                />
              </div>
            </div>
          )}
        </div>

        {/* Live Calculation Preview */}
        <div className="p-4 rounded-2xl bg-blue-950/30 border border-blue-500/40 text-center space-y-2">
          <p className="text-[11px] uppercase tracking-wider text-blue-300 font-bold">
            Recalculated DLS Target
          </p>
          <div className="flex items-baseline justify-center gap-2">
            <span className="text-4xl font-black font-mono text-white">
              {calculation.revisedTarget}
            </span>
            <span className="text-xs font-mono text-blue-300">
              Runs in {revisedOvers} Overs
            </span>
          </div>
          <p className="text-[10px] text-gray-400 font-mono">
            Resources: Team 1 ({calculation.team1Resource}%) vs Team 2 ({calculation.team2Resource}%)
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#232B3B]">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-[#181E2E] text-gray-300 text-xs font-semibold"
          >
            Cancel
          </button>
          <button
            onClick={handleApply}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-xs shadow-md transition-colors"
          >
            <Check className="w-4 h-4" />
            <span>Apply DLS Target</span>
          </button>
        </div>
      </div>
    </div>
  );
};

