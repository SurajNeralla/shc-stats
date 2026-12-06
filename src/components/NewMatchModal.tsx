import React, { useState, useMemo } from 'react';
import { useGullyStore } from '../store/useGullyStore';
import { MatchFormat } from '../types';
import { X, ArrowLeft } from 'lucide-react';

interface NewMatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStarted: () => void;
}

export const NewMatchModal: React.FC<NewMatchModalProps> = ({ isOpen, onClose, onStarted }) => {
  const { teams, startNewMatch } = useGullyStore();
  const [step, setStep] = useState<'teams' | 'toss' | 'openers'>('teams');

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

  const [strikerName, setStrikerName] = useState('');
  const [nonStrikerName, setNonStrikerName] = useState('');
  const [bowlerName, setBowlerName] = useState('');

  const { battingPlayers, bowlingPlayers, battingTeamLabel, bowlingTeamLabel } = useMemo(() => {
    const commonList = hasCommonPlayer
      ? commonPlayersText.split(',').map((s) => s.trim()).filter(Boolean)
      : [];

    const parseRoster = (txt: string, prefix: string) => {
      const parsed = txt.split(',').map((s) => s.trim()).filter(Boolean);
      const base =
        parsed.length > 0
          ? parsed
          : [`${prefix} Batter 1`, `${prefix} Batter 2`, `${prefix} Bowler 1`];
      const merged = [...base];
      commonList.forEach((c) => {
        if (!merged.some((m) => m.toLowerCase() === c.toLowerCase())) {
          merged.push(c);
        }
      });
      if (merged.length < 2) merged.push(`${prefix} Batter 2`);
      return merged;
    };

    const rosterA = parseRoster(teamAPlayersText, 'Team A');
    const rosterB = parseRoster(teamBPlayersText, 'Team B');

    const aBatsFirst =
      (tossWinner === 'A' && tossDecision === 'bat') ||
      (tossWinner === 'B' && tossDecision === 'bowl');

    return {
      battingPlayers: aBatsFirst ? rosterA : rosterB,
      bowlingPlayers: aBatsFirst ? rosterB : rosterA,
      battingTeamLabel: aBatsFirst ? teamAName || 'Team A' : teamBName || 'Team B',
      bowlingTeamLabel: aBatsFirst ? teamBName || 'Team B' : teamAName || 'Team A'
    };
  }, [
    teamAPlayersText,
    teamBPlayersText,
    hasCommonPlayer,
    commonPlayersText,
    tossWinner,
    tossDecision,
    teamAName,
    teamBName
  ]);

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

  const goToToss = (e: React.FormEvent) => {
    e.preventDefault();
    setStep('toss');
  };

  const goToOpeners = () => {
    setStrikerName(battingPlayers[0] || '');
    setNonStrikerName(battingPlayers[1] || battingPlayers[0] || '');
    setBowlerName(bowlingPlayers[0] || '');
    setStep('openers');
  };

  const handleStartMatch = (e: React.FormEvent) => {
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
      tossDecision,
      initialStrikerName: strikerName,
      initialNonStrikerName: nonStrikerName,
      initialBowlerName: bowlerName
    });
    setStep('teams');
    onStarted();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      {/* STEP 1: TEAMS & PLAYERS */}
      {step === 'teams' && (
        <form
          onSubmit={goToToss}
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
            className="w-full py-3 rounded-xl bg-white hover:bg-zinc-200 text-black font-bold text-sm transition-colors"
          >
            Next: Toss
          </button>
        </form>
      )}

      {/* STEP 2: TOSS POPUP */}
      {step === 'toss' && (
        <div className="w-full max-w-sm rounded-2xl bg-[#111116] border border-zinc-800 p-5 space-y-5">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
            <button
              type="button"
              onClick={() => setStep('teams')}
              className="flex items-center gap-1 text-xs text-zinc-400 hover:text-white"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
            <h3 className="text-base font-bold text-white">Coin Toss</h3>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-lg bg-zinc-900 text-zinc-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-2">
            <label className="text-xs text-zinc-400 block">Who won the toss?</label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'A' as const, label: teamAName || 'Team A' },
                { id: 'B' as const, label: teamBName || 'Team B' }
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTossWinner(t.id)}
                  className={`py-3 px-3 rounded-xl text-sm font-semibold border transition-colors ${
                    tossWinner === t.id
                      ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-300'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs text-zinc-400 block">Selected what?</label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'bat' as const, label: '🏏 Bat First' },
                { id: 'bowl' as const, label: '⚾ Bowl First' }
              ].map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setTossDecision(d.id)}
                  className={`py-3 px-3 rounded-xl text-sm font-semibold border transition-colors ${
                    tossDecision === d.id
                      ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-300'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={goToOpeners}
            className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-sm transition-colors"
          >
            Next: Select Openers &amp; Bowler
          </button>
        </div>
      )}

      {/* STEP 3: STRIKER, NON-STRIKER & OPENING BOWLER POPUP */}
      {step === 'openers' && (
        <form
          onSubmit={handleStartMatch}
          className="w-full max-w-sm rounded-2xl bg-[#111116] border border-zinc-800 p-5 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
            <button
              type="button"
              onClick={() => setStep('toss')}
              className="flex items-center gap-1 text-xs text-zinc-400 hover:text-white"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
            <h3 className="text-base font-bold text-white">Opening Players</h3>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-lg bg-zinc-900 text-zinc-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-zinc-400 block">
              Striker ({battingTeamLabel})
            </label>
            <select
              value={strikerName}
              onChange={(e) => setStrikerName(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white outline-none"
            >
              {battingPlayers.map((name) => (
                <option key={`s-${name}`} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-zinc-400 block">
              Non-Striker ({battingTeamLabel})
            </label>
            <select
              value={nonStrikerName}
              onChange={(e) => setNonStrikerName(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white outline-none"
            >
              {battingPlayers
                .filter((name) => name !== strikerName || battingPlayers.length === 1)
                .map((name) => (
                  <option key={`ns-${name}`} value={name}>
                    {name}
                  </option>
                ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-zinc-400 block">
              Opening Bowler ({bowlingTeamLabel})
            </label>
            <select
              value={bowlerName}
              onChange={(e) => setBowlerName(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white outline-none"
            >
              {bowlingPlayers.map((name) => (
                <option key={`b-${name}`} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-sm transition-colors"
          >
            Start Scoring
          </button>
        </form>
      )}
    </div>
  );
};
