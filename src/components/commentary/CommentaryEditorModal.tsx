import React, { useState, useEffect } from 'react';
import {
  BallEvent,
  DeliveryLength,
  FieldingAction,
  Player,
  ShotDirection,
  ShotType
} from '../../types/cricket';
import { CommentaryGenerator } from '../../engine/commentaryGenerator';
import { JokerBadge } from '../common/JokerBadge';
import { X, Sparkles, Check, MessageSquare, ShieldAlert } from 'lucide-react';

interface CommentaryEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  ball: BallEvent | null;
  playerNames: Record<string, string>;
  fieldingPlayers?: Player[];
  jokerPlayerIds?: string[];
  onSave: (ballId: string, updates: Partial<BallEvent>) => void;
}

const DELIVERY_TYPES: DeliveryLength[] = [
  'Good Length',
  'Yorker',
  'Full Toss',
  'Short Ball',
  'Bouncer',
  'Full Length',
  'Other'
];

const SHOT_TYPES: ShotType[] = [
  'Drive',
  'Pull',
  'Cut',
  'Sweep',
  'Flick',
  'Defensive',
  'Lofted Shot',
  'Other'
];

const SHOT_DIRECTIONS: ShotDirection[] = [
  'Cover',
  'Point',
  'Mid-off',
  'Mid-on',
  'Midwicket',
  'Square Leg',
  'Fine Leg',
  'Third Man',
  'Other'
];

const FIELDING_ACTIONS: FieldingAction[] = [
  'Stopped',
  'Misfield',
  'Dropped Catch',
  'Direct Hit',
  'Boundary'
];

export const CommentaryEditorModal: React.FC<CommentaryEditorModalProps> = ({
  isOpen,
  onClose,
  ball,
  playerNames,
  fieldingPlayers = [],
  jokerPlayerIds = [],
  onSave
}) => {
  const [text, setText] = useState('');
  const [deliveryType, setDeliveryType] = useState<DeliveryLength | undefined>();
  const [shotType, setShotType] = useState<ShotType | undefined>();
  const [shotDirection, setShotDirection] = useState<ShotDirection | undefined>();
  const [fieldingAction, setFieldingAction] = useState<FieldingAction | undefined>();
  const [fielderId, setFielderId] = useState<string | undefined>();

  useEffect(() => {
    if (ball) {
      setText(ball.commentaryText || '');
      setDeliveryType(ball.deliveryType);
      setShotType(ball.shotType);
      setShotDirection(ball.shotDirection);
      setFieldingAction(ball.fieldingAction);
      setFielderId(ball.dismissal?.fielderId);
    }
  }, [ball]);

  if (!isOpen || !ball) return null;

  const strikerName = playerNames[ball.strikerId] || 'Striker';
  const bowlerName = playerNames[ball.bowlerId] || 'Bowler';
  const isStrikerJoker = jokerPlayerIds.includes(ball.strikerId);
  const isBowlerJoker = jokerPlayerIds.includes(ball.bowlerId);

  const handleRegenerateFromDetails = () => {
    const fielderName = fielderId ? playerNames[fielderId] : undefined;
    const generated = CommentaryGenerator.generateBallCommentary({
      batterName: strikerName,
      bowlerName: bowlerName,
      batterRuns: ball.batterRuns,
      extraType: ball.extraType,
      extraRuns: ball.extraRuns,
      isWicket: ball.isWicket,
      dismissal: ball.dismissal,
      fielderName,
      deliveryType,
      shotType,
      shotDirection,
      fieldingAction
    });
    setText(generated);
  };

  const handleSave = () => {
    onSave(ball.id, {
      commentaryText: text.trim(),
      deliveryType,
      shotType,
      shotDirection,
      fieldingAction,
      isManualCommentary: true
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md">
      <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl bg-[#121622] border border-[#232B3B] p-5 space-y-4 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#232B3B] pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-primary/20 border border-primary/40 flex items-center justify-center text-primary">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-extrabold text-white">Cricbuzz Commentary Editor</h3>
                <span className="px-2 py-0.5 rounded-full bg-surface-elevated border border-primary/40 text-primary font-mono text-[10px] font-bold">
                  Ball {ball.overNumber}.{ball.deliveryNumber}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[#181E2E] border border-[#232B3B] text-amber-300 font-mono text-[10px] font-bold">
                  {ball.deliveryResult || `${ball.totalRuns} RUNS`}
                </span>
              </div>
              <p className="text-[11px] text-gray-400 flex items-center gap-1.5 mt-0.5">
                <span className="text-white font-semibold">{strikerName}</span>
                {isStrikerJoker && <JokerBadge size="xs" />}
                <span className="text-gray-500">vs</span>
                <span className="text-white font-semibold">{bowlerName}</span>
                {isBowlerJoker && <JokerBadge size="xs" />}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-[#181E2E] hover:bg-[#1A3123] text-gray-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Text Area */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-gray-300">Commentary Description</label>
            <button
              type="button"
              onClick={handleRegenerateFromDetails}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:text-primary-light transition-colors"
            >
              <Sparkles className="w-3 h-3" />
              <span>Regenerate from Details</span>
            </button>
          </div>
          <textarea
            rows={3}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Write commentary narration or use details below to auto-generate..."
            className="w-full p-3 rounded-2xl bg-[#181E2E] border border-[#232B3B] text-white text-xs outline-none focus:border-primary transition-all resize-none leading-relaxed"
          />
        </div>

        {/* Optional Delivery Details (Yorker, Shot, Direction, Fielding) */}
        <div className="p-3.5 rounded-2xl bg-[#181E2E]/60 border border-[#232B3B] space-y-3">
          <div className="flex items-center justify-between border-b border-[#232B3B] pb-1.5">
            <span className="text-xs font-bold text-primary uppercase tracking-wider">
              Optional Delivery Insights
            </span>
            <span className="text-[10px] text-gray-500">Optional • Enhances commentary</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {/* Delivery Length */}
            <div>
              <label className="block text-[11px] font-semibold text-gray-400 mb-1">
                Delivery Length
              </label>
              <select
                value={deliveryType || ''}
                onChange={(e) => setDeliveryType((e.target.value as DeliveryLength) || undefined)}
                className="w-full px-2.5 py-1.5 rounded-xl bg-[#121622] border border-[#232B3B] text-gray-200 outline-none"
              >
                <option value="">(None)</option>
                {DELIVERY_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            {/* Shot Type */}
            <div>
              <label className="block text-[11px] font-semibold text-gray-400 mb-1">Shot Type</label>
              <select
                value={shotType || ''}
                onChange={(e) => setShotType((e.target.value as ShotType) || undefined)}
                className="w-full px-2.5 py-1.5 rounded-xl bg-[#121622] border border-[#232B3B] text-gray-200 outline-none"
              >
                <option value="">(None)</option>
                {SHOT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            {/* Shot Direction */}
            <div>
              <label className="block text-[11px] font-semibold text-gray-400 mb-1">
                Shot Direction
              </label>
              <select
                value={shotDirection || ''}
                onChange={(e) => setShotDirection((e.target.value as ShotDirection) || undefined)}
                className="w-full px-2.5 py-1.5 rounded-xl bg-[#121622] border border-[#232B3B] text-gray-200 outline-none"
              >
                <option value="">(None)</option>
                {SHOT_DIRECTIONS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            {/* Fielding Action */}
            <div>
              <label className="block text-[11px] font-semibold text-gray-400 mb-1">
                Fielding Action
              </label>
              <select
                value={fieldingAction || ''}
                onChange={(e) => setFieldingAction((e.target.value as FieldingAction) || undefined)}
                className="w-full px-2.5 py-1.5 rounded-xl bg-[#121622] border border-[#232B3B] text-gray-200 outline-none"
              >
                <option value="">(None)</option>
                {FIELDING_ACTIONS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>

            {/* Fielder Selection if applicable */}
            {fieldingPlayers.length > 0 && (
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-gray-400 mb-1">
                  Involved Fielder
                </label>
                <select
                  value={fielderId || ''}
                  onChange={(e) => setFielderId(e.target.value || undefined)}
                  className="w-full px-2.5 py-1.5 rounded-xl bg-[#121622] border border-[#232B3B] text-gray-200 outline-none"
                >
                  <option value="">(None / General Field)</option>
                  {fieldingPlayers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} {jokerPlayerIds.includes(p.id) ? '🃏 [JOKER]' : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-2 border-t border-[#232B3B]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-[#181E2E] hover:bg-[#1A3123] text-gray-400 hover:text-white text-xs font-semibold transition-colors"
          >
            Skip / Close
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={!text.trim()}
            className="px-5 py-2 rounded-xl bg-primary hover:bg-primary disabled:opacity-50 text-black text-xs font-extrabold flex items-center gap-1.5 shadow-md shadow-surface-elevated transition-all"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Save Commentary</span>
          </button>
        </div>
      </div>
    </div>
  );
};
