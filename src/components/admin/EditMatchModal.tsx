import React, { useState } from 'react';
import { Match, MatchFormat, MatchType, MatchStatus } from '../../types/cricket';
import { X, Save, Trophy, Calendar, MapPin, Sliders, AlertCircle } from 'lucide-react';

interface EditMatchModalProps {
  match: Match;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updates: Partial<Match>) => Promise<void>;
}

export const EditMatchModal: React.FC<EditMatchModalProps> = ({
  match,
  isOpen,
  onClose,
  onSave
}) => {
  const [name, setName] = useState(match.name);
  const [tournamentName, setTournamentName] = useState(match.tournamentName || '');
  const [venue, setVenue] = useState(match.venue);
  const [date, setDate] = useState(match.date);
  const [format, setFormat] = useState<MatchFormat>(match.format);
  const [type, setType] = useState<MatchType>(match.type);
  const [status, setStatus] = useState<MatchStatus>(match.status);
  const [summary, setSummary] = useState(match.result?.summary || '');
  const [totalOvers, setTotalOvers] = useState(match.settings.totalOvers);
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      const updates: Partial<Match> = {
        name: name.trim(),
        tournamentName: tournamentName.trim(),
        venue: venue.trim(),
        date,
        format,
        type,
        status,
        settings: {
          ...match.settings,
          totalOvers: Number(totalOvers)
        }
      };

      if (summary.trim()) {
        updates.result = {
          ...(match.result || { isCompleted: status === 'completed', summary: '' }),
          isCompleted: status === 'completed',
          summary: summary.trim()
        };
      }

      await onSave(updates);
      onClose();
    } catch (err: any) {
      alert(`Failed to update match: ${err.message}`);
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
              <Trophy className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-white">Admin: Edit Match Details</h3>
              <p className="text-[11px] text-gray-400">Modify fixture settings, status or results</p>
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
            <label className="block text-xs font-semibold text-gray-300 mb-1">Match Title</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#181E2E] border border-[#232B3B] text-white text-xs outline-none focus:border-primary font-medium"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">Tournament</label>
              <input
                type="text"
                value={tournamentName}
                onChange={(e) => setTournamentName(e.target.value)}
                placeholder="League / Tournament name"
                className="w-full px-3.5 py-2 rounded-xl bg-[#181E2E] border border-[#232B3B] text-white text-xs outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">Venue</label>
              <input
                type="text"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                required
                className="w-full px-3.5 py-2 rounded-xl bg-[#181E2E] border border-[#232B3B] text-white text-xs outline-none focus:border-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-xl bg-[#181E2E] border border-[#232B3B] text-white text-xs outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">Match Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as MatchStatus)}
                className="w-full px-3 py-2 rounded-xl bg-[#181E2E] border border-[#232B3B] text-white text-xs outline-none"
              >
                <option value="live">Live</option>
                <option value="completed">Completed</option>
                <option value="upcoming">Upcoming</option>
                <option value="abandoned">Abandoned</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">Total Overs</label>
              <input
                type="number"
                min={1}
                max={100}
                value={totalOvers}
                onChange={(e) => setTotalOvers(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-[#181E2E] border border-[#232B3B] text-white text-xs outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">Format</label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as MatchFormat)}
                className="w-full px-3 py-2 rounded-xl bg-[#181E2E] border border-[#232B3B] text-white text-xs outline-none"
              >
                <option value="T10">T10</option>
                <option value="T20">T20</option>
                <option value="ODI">ODI</option>
                <option value="Test">Test</option>
                <option value="Custom">Custom</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">Ball / Ground Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as MatchType)}
                className="w-full px-3 py-2 rounded-xl bg-[#181E2E] border border-[#232B3B] text-white text-xs outline-none"
              >
                <option value="Turf Cricket">Turf Cricket</option>
                <option value="Tennis Ball">Tennis Ball</option>
                <option value="Leather Ball">Leather Ball</option>
                <option value="Box Cricket">Box Cricket</option>
                <option value="Gully Cricket">Gully Cricket</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">
              Result Summary (Override)
            </label>
            <input
              type="text"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="e.g. Strikers XI won by 14 runs"
              className="w-full px-3.5 py-2 rounded-xl bg-[#181E2E] border border-[#232B3B] text-white text-xs outline-none focus:border-primary"
            />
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
              <span>{saving ? 'Saving...' : 'Save Match'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

