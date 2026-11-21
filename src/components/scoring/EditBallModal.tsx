import React, { useState } from 'react';
import { BallEvent, ExtraType } from '../../types/cricket';
import { X, Edit3, Trash2 } from 'lucide-react';

interface EditBallModalProps {
  isOpen: boolean;
  onClose: () => void;
  balls: BallEvent[];
  playerNames: Record<string, string>;
  onEdit: (ballId: string, updates: Partial<BallEvent>) => void;
  onDelete: (ballId: string) => void;
}

export const EditBallModal: React.FC<EditBallModalProps> = ({
  isOpen,
  onClose,
  balls,
  playerNames,
  onEdit,
  onDelete
}) => {
  const [selectedBallId, setSelectedBallId] = useState<string>(
    balls.length > 0 ? balls[balls.length - 1].id : ''
  );
  const [batterRuns, setBatterRuns] = useState<number>(0);
  const [extraType, setExtraType] = useState<ExtraType>('none');
  const [extraRuns, setExtraRuns] = useState<number>(0);

  if (!isOpen) return null;

  const selectedBall = balls.find((b) => b.id === selectedBallId);

  const handleSelectBall = (b: BallEvent) => {
    setSelectedBallId(b.id);
    setBatterRuns(b.batterRuns);
    setExtraType(b.extraType);
    setExtraRuns(b.extraRuns);
  };

  const handleSaveEdit = () => {
    if (!selectedBall) return;
    onEdit(selectedBall.id, {
      batterRuns,
      extraType,
      extraRuns
    });
    onClose();
  };

  const handleDelete = () => {
    if (!selectedBall) return;
    if (confirm('Are you sure you want to delete this ball event? All subsequent statistics will be recalculated.')) {
      onDelete(selectedBall.id);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-3xl bg-[#121622] border border-[#232B3B] p-5 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#232B3B] pb-3">
          <div className="flex items-center gap-2">
            <Edit3 className="w-5 h-5 text-amber-400" />
            <h3 className="text-base font-extrabold text-white">Edit Ball Events</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg bg-[#181E2E] text-gray-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Recent Deliveries List */}
        <div>
          <label className="block text-xs font-semibold text-gray-300 mb-2">
            Select Delivery to Edit (Latest first)
          </label>
          <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
            {[...balls].reverse().map((b) => {
              const isSelected = b.id === selectedBallId;
              const strikerName = playerNames[b.strikerId] || 'Striker';
              const bowlerName = playerNames[b.bowlerId] || 'Bowler';

              let label = `${b.totalRuns} runs`;
              if (b.isWicket) label = 'WICKET';
              else if (b.extraType === 'wide') label = `WIDE (+${b.extraRuns})`;
              else if (b.extraType === 'noBall') label = `NO BALL (+${b.extraRuns})`;

              return (
                <div
                  key={b.id}
                  onClick={() => handleSelectBall(b)}
                  className={`p-2.5 rounded-xl border text-xs cursor-pointer flex items-center justify-between transition-all ${
                    isSelected
                      ? 'bg-surface-elevated/70 border-primary/60 text-white font-bold'
                      : 'bg-[#181E2E] border-[#232B3B] text-gray-300 hover:bg-[#1A3123]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-primary font-bold">
                      {b.overNumber}.{b.deliveryNumber}
                    </span>
                    <span>{bowlerName} to {strikerName}</span>
                  </div>
                  <span className="font-mono px-2 py-0.5 rounded bg-[#121622] text-amber-400">
                    {label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Edit Controls */}
        {selectedBall && (
          <div className="p-3.5 rounded-2xl bg-[#181E2E] border border-[#232B3B] space-y-3">
            <span className="text-xs font-bold text-gray-300 uppercase tracking-wider block">
              Adjust Ball #{selectedBall.eventSequence} ({selectedBall.overNumber}.{selectedBall.deliveryNumber})
            </span>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-gray-400 mb-1">
                  Batter Runs
                </label>
                <select
                  value={batterRuns}
                  onChange={(e) => setBatterRuns(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-[#121622] border border-[#232B3B] text-white text-xs outline-none"
                >
                  {[0, 1, 2, 3, 4, 5, 6].map((r) => (
                    <option key={r} value={r}>
                      {r} Run{r === 1 ? '' : 's'}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-gray-400 mb-1">
                  Extra Type
                </label>
                <select
                  value={extraType}
                  onChange={(e) => setExtraType(e.target.value as ExtraType)}
                  className="w-full px-3 py-2 rounded-xl bg-[#121622] border border-[#232B3B] text-white text-xs outline-none"
                >
                  <option value="none">None (Legal ball)</option>
                  <option value="wide">Wide</option>
                  <option value="noBall">No Ball</option>
                  <option value="bye">Bye</option>
                  <option value="legBye">Leg Bye</option>
                </select>
              </div>
            </div>

            {extraType !== 'none' && (
              <div>
                <label className="block text-[11px] font-semibold text-gray-400 mb-1">
                  Extra Runs
                </label>
                <input
                  type="number"
                  min={1}
                  value={extraRuns}
                  onChange={(e) => setExtraRuns(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-[#121622] border border-[#232B3B] text-white text-xs outline-none"
                />
              </div>
            )}
          </div>
        )}

        <div className="flex items-center justify-between pt-3 border-t border-[#232B3B]">
          <button
            onClick={handleDelete}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-950/60 hover:bg-red-900 border border-red-500/40 text-red-300 text-xs font-semibold"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete Ball</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-[#181E2E] text-gray-300 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              onClick={handleSaveEdit}
              className="px-5 py-2 rounded-xl bg-primary hover:bg-primary text-black text-xs font-extrabold shadow-md"
            >
              Save & Recalculate
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

