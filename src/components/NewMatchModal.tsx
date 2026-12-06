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
  const { teams, startNewMatch } = useGullyStore();
  const [teamAName, setTeamAName] = useState('Team A');
  const [teamBName, setTeamBName] = useState('Team B');
  const [teamAPlayersText, setTeamAPlayersText] = useState('');
  const [teamBPlayersText, setTeamBPlayersText] = useState('');
  const [hasCommonPlayer, setHasCommonPlayer] = useState(false);
  const [commonPlayersText, setCommonPlayersText] = useState('');
  const [format, setFormat] = useState<MatchFormat>('Limited overs');
  const [overs, setOvers] = useState(6);
  const [tossWinner, setTossWinner] = useState<'A' | 'B'>('A');
  const [tossDecision, setTossDecision] = useState<'bat' | 'bowl'>('bat');

  if (!isOpen) return null;

  const handleSelectSavedTeam = (side: 'A' | 'B', teamId: string) => {
    const found = teams.find((t) => t.id === teamId);
    if (!found) return;
    const names = found.players.map((p) => p.name).join(', ');
    if (side === 'A') {
      setTeamAName(found.name);
      if (names) setTeamAPlayersText(names);
    } else {
      setTeamBName(found.name);
      if (names) setTeamBPlayersText(names);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startNewMatch({
      teamAName,
      teamBName,
      teamAPlayers: teamAPlayersText.split(','),
      teamBPlayers: teamBPlayersText.split(','),
      commonPlayers: hasCommonPlayer ? commonPlayersText.split(',') : [],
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

        {/* Team 1 & Team 2 */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-xs text-zinc-400 block">Team 1</label>
            {teams.length > 0 && (
              <select
                onChange={(e) => handleSelectSavedTeam('A', e.target.value)}
                defaultValue=""
                className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-zinc-300 outline-none"
              >
                <option value="" disabled>
                  Pick saved team...
                </option>
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            )}
            <input
              type="text"
              value={teamAName}
              onChange={(e) => setTeamAName(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white outline-none"
              required
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs text-zinc-400 block">Team 2</label>
            {teams.length > 0 && (
              <select
                onChange={(e) => handleSelectSavedTeam('B', e.target.value)}
                defaultValue=""
                className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-zinc-300 outline-none"
              >
                <option value="" disabled>
                  Pick saved team...
                </option>
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            )}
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

        {/* Common Player Option */}
        <div className="p-3 rounded-xl bg-zinc-900/70 border border-zinc-800 space-y-2">
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-xs font-medium text-white">
              Common player (plays for both teams)
            </span>
            <input
              type="checkbox"
              checked={hasCommonPlayer}
              onChange={(e) => setHasCommonPlayer(e.target.checked)}
              className="rounded border-zinc-700 bg-zinc-800 text-emerald-500"
            />
          </label>
          {hasCommonPlayer && (
            <input
              type="text"
              placeholder="e.g. Hardik (comma-separated if multiple)"
              value={commonPlayersText}
              onChange={(e) => setCommonPlayersText(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white outline-none"
            />
          )}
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
