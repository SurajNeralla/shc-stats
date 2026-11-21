import React, { useState } from 'react';
import { DismissalType, Player } from '../../types/cricket';
import { X, AlertCircle } from 'lucide-react';

interface WicketModalProps {
  isOpen: boolean;
  onClose: () => void;
  striker: Player;
  nonStriker: Player;
  bowler: Player;
  fieldingPlayers: Player[];
  availableBatters: Player[];
  isFreeHit: boolean;
  jokerPlayerIds?: string[];
  onSubmit: (data: {
    dismissalType: DismissalType;
    dismissedPlayerId: string;
    fielderId?: string;
    incomingBatterId?: string;
  }) => void;
}

const DISMISSAL_OPTIONS: { type: DismissalType; label: string; requiresFielder?: boolean }[] = [
  { type: 'bowled', label: 'Bowled' },
  { type: 'caught', label: 'Caught', requiresFielder: true },
  { type: 'caught_and_bowled', label: 'Caught & Bowled' },
  { type: 'lbw', label: 'LBW' },
  { type: 'run_out', label: 'Run Out', requiresFielder: true },
  { type: 'stumped', label: 'Stumped', requiresFielder: true },
  { type: 'hit_wicket', label: 'Hit Wicket' },
  { type: 'retired_hurt', label: 'Retired Hurt (Not Out)' },
  { type: 'retired_out', label: 'Retired Out' },
  { type: 'obstructing_the_field', label: 'Obstructing the Field' }
];

export const WicketModal: React.FC<WicketModalProps> = ({
  isOpen,
  onClose,
  striker,
  nonStriker,
  bowler,
  fieldingPlayers,
  availableBatters,
  isFreeHit,
  jokerPlayerIds = [],
  onSubmit
}) => {
  const [dismissalType, setDismissalType] = useState<DismissalType>('bowled');
  const [dismissedPlayerId, setDismissedPlayerId] = useState<string>(striker.id);
  const [fielderId, setFielderId] = useState<string>(
    fieldingPlayers.length > 0 ? fieldingPlayers[0].id : ''
  );
  const [incomingBatterId, setIncomingBatterId] = useState<string>(
    availableBatters.length > 0 ? availableBatters[0].id : ''
  );

  if (!isOpen) return null;

  const currentOption = DISMISSAL_OPTIONS.find((o) => o.type === dismissalType);
  const needsFielder =
    currentOption?.requiresFielder && dismissalType !== 'caught_and_bowled';

  const handleConfirm = () => {
    onSubmit({
      dismissalType,
      dismissedPlayerId,
      fielderId: needsFielder ? fielderId : undefined,
      incomingBatterId: availableBatters.length > 0 ? incomingBatterId : undefined
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-surface-card border border-border-custom p-6 space-y-4 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border-custom pb-3">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-primary" />
            <h3 className="text-base font-bold text-white uppercase font-display tracking-wider">
              Fall of Wicket
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg bg-surface-elevated text-text-muted hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isFreeHit && (
          <div className="p-2.5 rounded-xl bg-primary/10 border border-primary/30 text-primary text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>FREE HIT active: Only Run Out / Retired Out permitted.</span>
          </div>
        )}

        {/* Dismissed Batter */}
        <div>
          <label className="block text-xs font-semibold text-text mb-1.5 font-mono uppercase text-[11px]">
            Dismissed Batter
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setDismissedPlayerId(striker.id)}
              className={`p-2.5 rounded-xl border text-xs font-bold text-center transition-all ${
                dismissedPlayerId === striker.id
                  ? 'bg-primary text-white border-primary shadow-md shadow-primary/25'
                  : 'bg-surface-elevated border-border-custom text-text-muted hover:text-white'
              }`}
            >
              {striker.name} (Striker)
            </button>
            <button
              type="button"
              onClick={() => setDismissedPlayerId(nonStriker.id)}
              className={`p-2.5 rounded-xl border text-xs font-bold text-center transition-all ${
                dismissedPlayerId === nonStriker.id
                  ? 'bg-primary text-white border-primary shadow-md shadow-primary/25'
                  : 'bg-surface-elevated border-border-custom text-text-muted hover:text-white'
              }`}
            >
              {nonStriker.name} (Non-Striker)
            </button>
          </div>
        </div>

        {/* Dismissal Type */}
        <div>
          <label className="block text-xs font-semibold text-text mb-1.5 font-mono uppercase text-[11px]">
            Dismissal Method
          </label>
          <select
            value={dismissalType}
            onChange={(e) => setDismissalType(e.target.value as DismissalType)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-custom text-white text-xs outline-none"
          >
            {DISMISSAL_OPTIONS.map((opt) => (
              <option key={opt.type} value={opt.type}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Fielder Selection (if caught / run out / stumped) */}
        {needsFielder && (
          <div>
            <label className="block text-xs font-semibold text-text mb-1.5 font-mono uppercase text-[11px]">
              Fielder / Wicketkeeper
            </label>
            <select
              value={fielderId}
              onChange={(e) => setFielderId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-custom text-white text-xs outline-none"
            >
              {fieldingPlayers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} {jokerPlayerIds.includes(p.id) ? '🃏 [JOKER]' : ''} ({p.role})
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Incoming Batter Selection */}
        {availableBatters.length > 0 ? (
          <div>
            <label className="block text-xs font-semibold text-text mb-1.5 font-mono uppercase text-[11px]">
              Next Incoming Batter
            </label>
            <select
              value={incomingBatterId}
              onChange={(e) => setIncomingBatterId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-custom text-white text-xs outline-none"
            >
              {availableBatters.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} {jokerPlayerIds.includes(p.id) ? '🃏 [JOKER]' : ''} ({p.role})
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div className="p-2.5 rounded-xl bg-surface-subtle text-[11px] text-text-muted border border-border-custom">
            No further batters available (innings will conclude).
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2 pt-3 border-t border-border-custom">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-surface-elevated hover:bg-border-custom text-text-muted hover:text-white text-xs font-semibold"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            className="px-5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-md shadow-primary/25"
          >
            Confirm Wicket
          </button>
        </div>
      </div>
    </div>
  );
};
