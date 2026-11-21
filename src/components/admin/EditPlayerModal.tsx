import React, { useState } from 'react';
import { Player, PlayerRole } from '../../types/cricket';
import { X, Save, User, Shield } from 'lucide-react';

interface EditPlayerModalProps {
  player: Player;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updated: Player) => Promise<void>;
}

export const EditPlayerModal: React.FC<EditPlayerModalProps> = ({
  player,
  isOpen,
  onClose,
  onSave
}) => {
  const [name, setName] = useState(player.name);
  const [role, setRole] = useState<PlayerRole>(player.role);
  const [jerseyNumber, setJerseyNumber] = useState<number | ''>(
    player.jerseyNumber !== undefined ? player.jerseyNumber : ''
  );
  const [battingStyle, setBattingStyle] = useState(player.battingStyle || 'Right-hand bat');
  const [bowlingStyle, setBowlingStyle] = useState(player.bowlingStyle || 'Right-arm fast');
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    try {
      setSaving(true);
      const updated: Player = {
        ...player,
        name: name.trim(),
        role,
        jerseyNumber: jerseyNumber !== '' ? Number(jerseyNumber) : undefined,
        battingStyle: battingStyle as any,
        bowlingStyle: bowlingStyle as any
      };
      await onSave(updated);
      onClose();
    } catch (err: any) {
      alert(`Failed to save player: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="relative w-full max-w-md bg-[#121622] border border-primary/30 rounded-3xl p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between border-b border-[#232B3B] pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-surface-elevated/60 border border-primary/40 text-primary">
              <User className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-white">Admin: Edit Player Profile</h3>
              <p className="text-[11px] text-gray-400">Update player details and playing styles</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#181E2E] border border-[#232B3B] text-gray-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">Player Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#181E2E] border border-[#232B3B] text-white text-xs outline-none focus:border-primary"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">Primary Role</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as PlayerRole)}
                className="w-full px-3 py-2 rounded-xl bg-[#181E2E] border border-[#232B3B] text-white text-xs outline-none"
              >
                <option value="Batsman">Batsman</option>
                <option value="Bowler">Bowler</option>
                <option value="All-rounder">All-rounder</option>
                <option value="Wicketkeeper">Wicketkeeper</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">Jersey Number</label>
              <input
                type="number"
                min={0}
                max={999}
                value={jerseyNumber}
                onChange={(e) => setJerseyNumber(e.target.value === '' ? '' : Number(e.target.value))}
                placeholder="Optional (e.g. 18)"
                className="w-full px-3 py-2 rounded-xl bg-[#181E2E] border border-[#232B3B] text-white text-xs outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">Batting Style</label>
              <select
                value={battingStyle}
                onChange={(e) => setBattingStyle(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-[#181E2E] border border-[#232B3B] text-white text-xs outline-none"
              >
                <option value="Right-hand bat">Right-hand bat</option>
                <option value="Left-hand bat">Left-hand bat</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">Bowling Style</label>
              <select
                value={bowlingStyle}
                onChange={(e) => setBowlingStyle(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-[#181E2E] border border-[#232B3B] text-white text-xs outline-none"
              >
                <option value="Right-arm fast">Right-arm fast</option>
                <option value="Right-arm spin">Right-arm spin</option>
                <option value="Left-arm fast">Left-arm fast</option>
                <option value="Left-arm spin">Left-arm spin</option>
              </select>
            </div>
          </div>

          <div className="pt-3 border-t border-[#232B3B] flex items-center justify-end gap-2">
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
              <span>{saving ? 'Saving...' : 'Update Player'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

