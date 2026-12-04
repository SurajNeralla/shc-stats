import React, { useState } from 'react';
import { useGullyStore } from '../store/useGullyStore';
import { MatchFormat } from '../types';
import { X } from 'lucide-react';

interface NewMatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStarted: () => void;
}

export const NewMatchModal: React.FC<NewMatchModalProps> = ({ isOpen, onClose, onStarted }) => {
  const { startNewMatch } = useGullyStore();
  const [teamAName, setTeamAName] = useState('Team A');
  const [teamBName, setTeamBName] = useState('Team B');
  const [teamAPlayersText, setTeamAPlayersText] = useState('');
  const [teamBPlayersText, setTeamBPlayersText] = useState('');
  const [format, setFormat] = useState<MatchFormat>('Limited overs');
  const [overs, setOvers] = useState(6);
  const [tossWinner, setTossWinner] = useState<'A' | 'B'>('A');
  const [tossDecision, setTossDecision] = useState<'bat' | 'bowl'>('bat');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startNewMatch({
      teamAName,
      teamBName,
      teamAPlayers: teamAPlayersText.split(','),
      teamBPlayers: teamBPlayersText.split(','),
      format,
      overs,
      tossWinner,
      tossDecision
    });
    onStarted();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl bg-[#111116] border border-zinc-800 p-5 space-y-4 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
          <h3 className="text-base font-bold text-white">Start new match</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg bg-zinc-900 text-zinc-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-zinc-400 block mb-1">Team 1</label>
            <input
              type="text"
              value={teamAName}
              onChange={(e) => setTeamAName(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white outline-none"
              required
            />
          </div>
          <div>
            <label className="text-xs text-zinc-400 block mb-1">Team 2</label>
            <input
              type="text"
              value={teamBName}
              onChange={(e) => setTeamBName(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white outline-none"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-zinc-400 block mb-1">Format</label>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as MatchFormat)}
              className="w-full px-3 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white outline-none"
            >
              <option value="Limited overs">Limited overs</option>
              <option value="Test">Test</option>
            </select>
          </div>
          {format === 'Limited overs' && (
            <div>
              <label className="text-xs text-zinc-400 block mb-1">Overs</label>
              <input
                type="number"
                min={1}
                max={50}
                value={overs}
                onChange={(e) => setOvers(Number(e.target.value) || 6)}
                className="w-full px-3 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white outline-none"
              />
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-zinc-400 block mb-1">Toss won by</label>
            <select
              value={tossWinner}
              onChange={(e) => setTossWinner(e.target.value as 'A' | 'B')}
              className="w-full px-3 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white outline-none"
            >
              <option value="A">{teamAName || 'Team A'}</option>
              <option value="B">{teamBName || 'Team B'}</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-zinc-400 block mb-1">Elected to</label>
            <select
              value={tossDecision}
              onChange={(e) => setTossDecision(e.target.value as 'bat' | 'bowl')}
              className="w-full px-3 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white outline-none"
            >
              <option value="bat">Bat</option>
              <option value="bowl">Bowl</option>
            </select>
          </div>
        </div>

        <div>
          <label className="text-xs text-zinc-400 block mb-1">
            {teamAName || 'Team 1'} Players (optional, comma-separated)
          </label>
          <input
            type="text"
            placeholder="e.g. Rohit, Virat, Bumrah"
            value={teamAPlayersText}
            onChange={(e) => setTeamAPlayersText(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white outline-none"
          />
        </div>

        <div>
          <label className="text-xs text-zinc-400 block mb-1">
            {teamBName || 'Team 2'} Players (optional, comma-separated)
          </label>
          <input
            type="text"
            placeholder="e.g. Dhoni, Jadeja, Raina"
            value={teamBPlayersText}
            onChange={(e) => setTeamBPlayersText(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white outline-none"
          />
        </div>

        <button
          type="submit"
          className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-sm transition-colors"
        >
          Start Scoring
        </button>
      </form>
    </div>
  );
};
