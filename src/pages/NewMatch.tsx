import React, { useState, useEffect } from 'react';
import { useCricket } from '../context/CricketContext';
import { MatchService } from '../services/matchService';
import { PlayerService } from '../services/playerService';
import {
  MatchFormat,
  MatchType,
  MatchSettings,
  TossDecision,
  Team,
  Player,
  PlayerRole
} from '../types/cricket';
import {
  Trophy,
  Check,
  ChevronRight,
  ChevronLeft,
  Users,
  Settings as SettingsIcon,
  Coins,
  Play,
  Shuffle,
  Plus,
  Trash2,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  UserCheck
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { JokerBadge } from '../components/common/JokerBadge';

interface NewMatchProps {
  onNavigate: (view: string, matchId?: string) => void;
}

export const NewMatch: React.FC<NewMatchProps> = ({ onNavigate }) => {
  const { setActiveMatch } = useCricket();

  const [step, setStep] = useState<number>(1);

  // Step 1: Match Details
  const [matchName, setMatchName] = useState('Skyhigh Cricket Match');
  const [tournamentName, setTournamentName] = useState('Weekend Championship');
  const [venue, setVenue] = useState('City Turf Grounds');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [format, setFormat] = useState<MatchFormat>('T20');
  const [type, setType] = useState<MatchType>('Turf Cricket');

  // Step 2: Teams & Dynamic Player Arrangement
  const [teamAName, setTeamAName] = useState('Strikers XI');
  const [teamAColor, setTeamAColor] = useState('#E11D48');
  const [teamBName, setTeamBName] = useState('Titans XI');
  const [teamBColor, setTeamBColor] = useState('#3B82F6');

  // Master Pool of all registered players
  const [allPlayers, setAllPlayers] = useState<Player[]>([]);
  const [teamAPlayerIds, setTeamAPlayerIds] = useState<string[]>([]);
  const [teamBPlayerIds, setTeamBPlayerIds] = useState<string[]>([]);
  const [jokerPlayerIds, setJokerPlayerIds] = useState<string[]>([]);

  // Selection mode: manual or random generator
  const [assignmentMode, setAssignmentMode] = useState<'manual' | 'random'>('manual');
  const [balanceRoles, setBalanceRoles] = useState(true);

  // Quick inline player creation
  const [quickPlayerName, setQuickPlayerName] = useState('');
  const [quickPlayerRole, setQuickPlayerRole] = useState<PlayerRole>('All-rounder');

  // Step 3: Match Settings
  const [settings, setSettings] = useState<MatchSettings>({
    totalOvers: 20,
    wicketsPerInnings: 10,
    maxOversPerBowler: 4,
    powerplayOvers: 6,
    wideRuns: 1,
    noBallRuns: 1,
    isFreeHitEnabled: true,
    rebowlingWides: true,
    rebowlingNoBalls: true
  });

  // Step 4: Toss & Openers
  const [tossWinnerTeam, setTossWinnerTeam] = useState<'teamA' | 'teamB'>('teamA');
  const [tossDecision, setTossDecision] = useState<TossDecision>('bat');
  const [strikerId, setStrikerId] = useState<string>('');
  const [nonStrikerId, setNonStrikerId] = useState<string>('');
  const [bowlerId, setBowlerId] = useState<string>('');

  const [loading, setLoading] = useState(false);

  // Load master pool of players on mount
  useEffect(() => {
    loadMasterPlayers();
  }, []);

  const loadMasterPlayers = async () => {
    const list = await PlayerService.getAllPlayers();
    setAllPlayers(list);
  };

  const handleQuickAddPlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickPlayerName.trim()) return;

    const newP = PlayerService.createPlayer(quickPlayerName.trim(), quickPlayerRole);
    await PlayerService.savePlayer(newP);
    setAllPlayers((prev) => [...prev, newP]);
    setQuickPlayerName('');
  };

  // Format change updater
  const handleFormatChange = (f: MatchFormat) => {
    setFormat(f);
    let overs = 20;
    let maxBowler = 4;
    let pp = 6;
    if (f === 'T10') {
      overs = 10;
      maxBowler = 2;
      pp = 3;
    } else if (f === 'ODI') {
      overs = 50;
      maxBowler = 10;
      pp = 10;
    } else if (f === 'Test') {
      overs = 90;
      maxBowler = 30;
      pp = 0;
    }
    setSettings((prev) => ({
      ...prev,
      totalOvers: overs,
      maxOversPerBowler: maxBowler,
      powerplayOvers: pp
    }));
  };

  // Joker Designation Toggle
  const toggleJokerDesignation = (playerId: string) => {
    setJokerPlayerIds((prev) => {
      if (prev.includes(playerId)) {
        // Un-designating Joker: if in both teams, remove from Team B to preserve regular uniqueness
        setTeamBPlayerIds((b) => b.filter((id) => id !== playerId));
        return prev.filter((id) => id !== playerId);
      } else {
        return [...prev, playerId];
      }
    });
  };

  // Player Assignment Helpers
  const assignToTeamA = (playerId: string) => {
    const isJoker = jokerPlayerIds.includes(playerId);
    if (!isJoker) {
      setTeamBPlayerIds((prev) => prev.filter((id) => id !== playerId));
    }
    setTeamAPlayerIds((prev) => (prev.includes(playerId) ? prev : [...prev, playerId]));
  };

  const assignToTeamB = (playerId: string) => {
    const isJoker = jokerPlayerIds.includes(playerId);
    if (!isJoker) {
      setTeamAPlayerIds((prev) => prev.filter((id) => id !== playerId));
    }
    setTeamBPlayerIds((prev) => (prev.includes(playerId) ? prev : [...prev, playerId]));
  };

  const assignToBothTeams = (playerId: string) => {
    if (!jokerPlayerIds.includes(playerId)) {
      setJokerPlayerIds((prev) => [...prev, playerId]);
    }
    setTeamAPlayerIds((prev) => (prev.includes(playerId) ? prev : [...prev, playerId]));
    setTeamBPlayerIds((prev) => (prev.includes(playerId) ? prev : [...prev, playerId]));
  };

  const unassignFromTeamA = (playerId: string) => {
    setTeamAPlayerIds((prev) => prev.filter((id) => id !== playerId));
  };

  const unassignFromTeamB = (playerId: string) => {
    setTeamBPlayerIds((prev) => prev.filter((id) => id !== playerId));
  };

  const unassignPlayer = (playerId: string) => {
    setTeamAPlayerIds((prev) => prev.filter((id) => id !== playerId));
    setTeamBPlayerIds((prev) => prev.filter((id) => id !== playerId));
  };

  // 🎲 Random Team Generator
  const handleRandomGenerate = () => {
    if (allPlayers.length < 2) {
      alert('Please add at least 2 players to the pool before generating random teams.');
      return;
    }

    const jokers = allPlayers.filter((p) => jokerPlayerIds.includes(p.id));
    const regularPlayers = allPlayers.filter((p) => !jokerPlayerIds.includes(p.id));

    const { teamAPlayers, teamBPlayers } = PlayerService.generateRandomTeams(
      regularPlayers,
      balanceRoles
    );

    const fullTeamA = [...teamAPlayers, ...jokers].map((p) => p.id);
    const fullTeamB = [...teamBPlayers, ...jokers].map((p) => p.id);

    setTeamAPlayerIds(fullTeamA);
    setTeamBPlayerIds(fullTeamB);

    confetti({
      particleCount: 70,
      spread: 80,
      origin: { y: 0.6 }
    });
  };

  // Derived Squads
  const teamAPlayersList = allPlayers.filter((p) => teamAPlayerIds.includes(p.id));
  const teamBPlayersList = allPlayers.filter((p) => teamBPlayerIds.includes(p.id));
  const unassignedPlayers = allPlayers.filter(
    (p) => !teamAPlayerIds.includes(p.id) && !teamBPlayerIds.includes(p.id)
  );

  // Batting and Bowling team for Step 4
  const isTeamABatting =
    (tossDecision === 'bat' && tossWinnerTeam === 'teamA') ||
    (tossDecision === 'bowl' && tossWinnerTeam === 'teamB');

  const battingTeamPlayers = isTeamABatting ? teamAPlayersList : teamBPlayersList;
  const bowlingTeamPlayers = isTeamABatting ? teamBPlayersList : teamAPlayersList;
  const battingTeamName = isTeamABatting ? teamAName : teamBName;
  const bowlingTeamName = isTeamABatting ? teamBName : teamAName;

  // Auto-set openers when batting/bowling team changes
  useEffect(() => {
    if (battingTeamPlayers.length >= 2) {
      setStrikerId(battingTeamPlayers[0].id);
      setNonStrikerId(battingTeamPlayers[1].id);
    } else if (battingTeamPlayers.length === 1) {
      setStrikerId(battingTeamPlayers[0].id);
      setNonStrikerId('');
    }

    if (bowlingTeamPlayers.length > 0) {
      const bow =
        bowlingTeamPlayers.find((p) => p.role === 'Bowler') ||
        bowlingTeamPlayers[bowlingTeamPlayers.length - 1];
      setBowlerId(bow.id);
    }
  }, [tossWinnerTeam, tossDecision, teamAPlayerIds, teamBPlayerIds]);

  // Start match
  const handleStartMatch = async () => {
    if (!teamAName.trim() || !teamBName.trim()) {
      alert('Please enter names for both teams.');
      return;
    }
    if (teamAPlayersList.length < 2) {
      alert(`Please assign at least 2 players to ${teamAName}.`);
      return;
    }
    if (teamBPlayersList.length < 1) {
      alert(`Please assign at least 1 player to ${teamBName}.`);
      return;
    }
    if (!strikerId || !nonStrikerId || !bowlerId) {
      alert('Please select opening Striker, Non-Striker and Bowler.');
      return;
    }
    if (strikerId === nonStrikerId) {
      alert('Striker and Non-Striker cannot be the same player.');
      return;
    }

    try {
      setLoading(true);

      const teamA: Team = {
        id: `team_a_${Date.now()}`,
        name: teamAName.trim(),
        shortName: teamAName.trim().slice(0, 3).toUpperCase(),
        primaryColor: teamAColor,
        players: teamAPlayersList
      };

      const teamB: Team = {
        id: `team_b_${Date.now()}`,
        name: teamBName.trim(),
        shortName: teamBName.trim().slice(0, 3).toUpperCase(),
        primaryColor: teamBColor,
        players: teamBPlayersList
      };

      const match = await MatchService.createMatch({
        name: matchName,
        tournamentName,
        venue,
        date,
        format,
        type,
        teamA,
        teamB,
        playingXI_A: teamAPlayersList.map((p) => p.id),
        playingXI_B: teamBPlayersList.map((p) => p.id),
        jokerPlayerIds,
        settings: {
          ...settings,
          wicketsPerInnings: Math.min(settings.wicketsPerInnings, teamAPlayersList.length)
        },
        tossWinnerId: tossWinnerTeam === 'teamA' ? teamA.id : teamB.id,
        tossDecision,
        strikerId,
        nonStrikerId,
        bowlerId
      });

      setActiveMatch(match);
      onNavigate('scoring', match.id);
    } catch (err: any) {
      alert(`Failed to start match: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20 md:pb-8">
      {/* Step Indicator Header */}
      <div className="p-4 rounded-2xl bg-[#121622] border border-[#232B3B]">
        <div className="flex items-center justify-between text-xs">
          {[
            { num: 1, label: 'Match Details' },
            { num: 2, label: 'Teams & Players' },
            { num: 3, label: 'Rules & Settings' },
            { num: 4, label: 'Toss & Openers' }
          ].map((s) => (
            <div
              key={s.num}
              onClick={() => s.num < step && setStep(s.num)}
              className={`flex items-center gap-2 cursor-pointer ${
                step === s.num
                  ? 'text-primary font-bold'
                  : step > s.num
                  ? 'text-gray-300'
                  : 'text-gray-500'
              }`}
            >
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-mono font-bold transition-all ${
                  step === s.num
                    ? 'bg-primary text-black shadow-md shadow-primary-hover/50'
                    : step > s.num
                    ? 'bg-surface-elevated text-primary border border-primary/40'
                    : 'bg-[#181E2E] text-gray-500'
                }`}
              >
                {step > s.num ? <Check className="w-3.5 h-3.5" /> : s.num}
              </div>
              <span className="hidden sm:inline">{s.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* STEP 1: MATCH DETAILS */}
      {step === 1 && (
        <div className="p-6 rounded-3xl bg-[#121622] border border-[#232B3B] space-y-5">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Trophy className="w-5 h-5 text-primary" />
            <span>Step 1: Match Details</span>
          </h2>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                Match Title
              </label>
              <input
                type="text"
                value={matchName}
                onChange={(e) => setMatchName(e.target.value)}
                placeholder="e.g. Weekend Turf Final"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#181E2E] border border-[#232B3B] focus:border-primary text-white text-sm outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                  Tournament / Series
                </label>
                <input
                  type="text"
                  value={tournamentName}
                  onChange={(e) => setTournamentName(e.target.value)}
                  placeholder="e.g. Premier Cup"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#181E2E] border border-[#232B3B] focus:border-primary text-white text-sm outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                  Ground / Venue
                </label>
                <input
                  type="text"
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  placeholder="e.g. City Turf Arena"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#181E2E] border border-[#232B3B] focus:border-primary text-white text-sm outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                  Date
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#181E2E] border border-[#232B3B] focus:border-primary text-white text-sm outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                  Match Format
                </label>
                <select
                  value={format}
                  onChange={(e) => handleFormatChange(e.target.value as MatchFormat)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#181E2E] border border-[#232B3B] focus:border-primary text-white text-sm outline-none"
                >
                  <option value="T10">T10 (10 Overs)</option>
                  <option value="T20">T20 (20 Overs)</option>
                  <option value="ODI">ODI (50 Overs)</option>
                  <option value="Test">Test Match</option>
                  <option value="Custom">Custom Overs</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                  Match Type
                </label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as MatchType)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#181E2E] border border-[#232B3B] focus:border-primary text-white text-sm outline-none"
                >
                  <option value="Turf Cricket">Turf Cricket</option>
                  <option value="Tennis Ball">Tennis Ball</option>
                  <option value="Leather Ball">Leather Ball</option>
                  <option value="Box Cricket">Box Cricket</option>
                  <option value="Gully Cricket">Gully Cricket</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t border-[#232B3B]">
            <button
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary text-white font-bold text-sm transition-all"
            >
              <span>Next: Teams & Player Sorting</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: TEAM NAMES & DYNAMIC PLAYER ALLOCATION */}
      {step === 2 && (
        <div className="p-6 rounded-3xl bg-[#121622] border border-[#232B3B] space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#232B3B] pb-4">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-primary" />
                <span>Step 2: Team Names & Player Sorting</span>
              </h2>
              <p className="text-xs text-gray-400 mt-0.5">
                Assign players into two teams manually or use the random team generator
              </p>
            </div>

            {/* Mode Toggle (Manual vs Random Generator) */}
            <div className="flex items-center gap-1.5 bg-[#181E2E] p-1 rounded-xl border border-[#232B3B] self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setAssignmentMode('manual')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  assignmentMode === 'manual'
                    ? 'bg-primary text-black shadow-sm'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                ✋ Manual Sort
              </button>
              <button
                type="button"
                onClick={() => setAssignmentMode('random')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
                  assignmentMode === 'random'
                    ? 'bg-amber-500 text-black shadow-sm'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>🎲 Random Generator</span>
              </button>
            </div>
          </div>

          {/* 1. TEAM NAMES INPUTS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Team A */}
            <div className="p-4 rounded-2xl bg-[#181E2E] border border-[#232B3B] space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-primary uppercase tracking-wider">
                  Team A Name
                </label>
                <span className="font-mono text-xs px-2 py-0.5 rounded bg-[#121622] text-primary-light font-bold">
                  {teamAPlayersList.length} Players Assigned
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  required
                  value={teamAName}
                  onChange={(e) => setTeamAName(e.target.value)}
                  placeholder="e.g. Vikings"
                  className="flex-1 px-3 py-2 rounded-xl bg-[#121622] border border-[#232B3B] text-white text-sm font-bold outline-none focus:border-primary"
                />
                <input
                  type="color"
                  value={teamAColor}
                  onChange={(e) => setTeamAColor(e.target.value)}
                  className="w-9 h-9 rounded-xl bg-transparent cursor-pointer border border-[#232B3B]"
                  title="Team Color"
                />
              </div>
            </div>

            {/* Team B */}
            <div className="p-4 rounded-2xl bg-[#181E2E] border border-[#232B3B] space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-blue-400 uppercase tracking-wider">
                  Team B Name
                </label>
                <span className="font-mono text-xs px-2 py-0.5 rounded bg-[#121622] text-blue-300 font-bold">
                  {teamBPlayersList.length} Players Assigned
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  required
                  value={teamBName}
                  onChange={(e) => setTeamBName(e.target.value)}
                  placeholder="e.g. Titans"
                  className="flex-1 px-3 py-2 rounded-xl bg-[#121622] border border-[#232B3B] text-white text-sm font-bold outline-none focus:border-blue-500"
                />
                <input
                  type="color"
                  value={teamBColor}
                  onChange={(e) => setTeamBColor(e.target.value)}
                  className="w-9 h-9 rounded-xl bg-transparent cursor-pointer border border-[#232B3B]"
                  title="Team Color"
                />
              </div>
            </div>
          </div>

          {/* 2. QUICK ADD PLAYER INLINE FORM */}
          <form
            onSubmit={handleQuickAddPlayer}
            className="p-3.5 rounded-2xl bg-[#121622] border border-[#232B3B] flex flex-col sm:flex-row items-center gap-2"
          >
            <input
              type="text"
              value={quickPlayerName}
              onChange={(e) => setQuickPlayerName(e.target.value)}
              placeholder="Quick Add Player to Pool (e.g. Rohit, Alex, Suraj)..."
              className="flex-1 w-full px-3.5 py-2 rounded-xl bg-[#181E2E] border border-[#232B3B] text-white text-xs outline-none focus:border-primary"
            />
            <select
              value={quickPlayerRole}
              onChange={(e) => setQuickPlayerRole(e.target.value as PlayerRole)}
              className="px-3 py-2 rounded-xl bg-[#181E2E] border border-[#232B3B] text-gray-300 text-xs outline-none w-full sm:w-auto"
            >
              <option value="All-rounder">All-rounder</option>
              <option value="Batsman">Batsman</option>
              <option value="Bowler">Bowler</option>
              <option value="Wicketkeeper">Wicketkeeper</option>
            </select>
            <button
              type="submit"
              disabled={!quickPlayerName.trim()}
              className="px-4 py-2 rounded-xl bg-primary disabled:bg-[#181E2E] disabled:text-gray-500 hover:bg-primary text-white font-bold text-xs transition-colors flex items-center justify-center gap-1.5 w-full sm:w-auto shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add Player</span>
            </button>
          </form>

          {/* 3. RANDOM GENERATOR ACTION BOX (if Random Mode) */}
          {assignmentMode === 'random' && (
            <div className="p-5 rounded-2xl bg-gradient-to-r from-amber-950/40 via-[#181E2E] to-amber-950/40 border border-amber-500/40 space-y-3 text-center">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold uppercase">
                <Shuffle className="w-3.5 h-3.5" />
                <span>Automated Fair Squad Generator</span>
              </div>
              <p className="text-xs text-gray-300 max-w-md mx-auto">
                Randomly divides all {allPlayers.length} players into {teamAName} and {teamBName} evenly.
              </p>

              <div className="flex items-center justify-center gap-2 pt-1">
                <label className="flex items-center gap-2 text-xs text-gray-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={balanceRoles}
                    onChange={(e) => setBalanceRoles(e.target.checked)}
                    className="w-4 h-4 accent-amber-500 rounded"
                  />
                  <span>Balance Batting & Bowling Roles</span>
                </label>
              </div>

              <button
                type="button"
                onClick={handleRandomGenerate}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-black font-black text-sm shadow-xl transition-transform active:scale-95"
              >
                <Shuffle className="w-4 h-4" />
                <span>🎲 Randomly Generate Teams</span>
              </button>
            </div>
          )}

          {/* 3.5 JOKER ROLE EXPLANATION STRIP */}
          <div className="p-3.5 rounded-2xl bg-purple-950/40 border border-purple-500/30 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xl">🃏</span>
              <div>
                <p className="text-xs font-bold text-purple-200">
                  Joker Player Role Supported
                </p>
                <p className="text-[11px] text-gray-400">
                  Designate one or multiple players as Joker. Jokers can play, bat, bowl, and score for BOTH teams in the same match.
                </p>
              </div>
            </div>
            {jokerPlayerIds.length > 0 && (
              <span className="px-2.5 py-1 rounded-full bg-purple-900/60 border border-purple-500/40 text-purple-300 text-xs font-bold font-mono shrink-0">
                {jokerPlayerIds.length} Joker{jokerPlayerIds.length > 1 ? 's' : ''} Active
              </span>
            )}
          </div>

          {/* 4. SQUAD LISTS PREVIEW & MANUAL ASSIGNMENT */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Team A Squad Box */}
            <div className="p-4 rounded-2xl bg-[#0A0D14] border border-primary/30 space-y-3">
              <div className="flex items-center justify-between border-b border-[#232B3B] pb-2">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full" style={{ backgroundColor: teamAColor }} />
                  <h3 className="text-xs font-extrabold text-white">{teamAName}</h3>
                </div>
                <span className="text-[11px] font-mono text-primary font-bold">
                  {teamAPlayersList.length} Players
                </span>
              </div>

              {teamAPlayersList.length === 0 ? (
                <div className="p-6 text-center text-xs text-gray-500 italic">
                  No players assigned yet. Click "+ {teamAName}" below or use Random Generator.
                </div>
              ) : (
                <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
                  {teamAPlayersList.map((p, idx) => {
                    const isJoker = jokerPlayerIds.includes(p.id);
                    const isInTeamB = teamBPlayerIds.includes(p.id);

                    return (
                      <div
                        key={p.id}
                        className={`p-2.5 rounded-xl border flex items-center justify-between text-xs ${
                          isJoker
                            ? 'bg-purple-950/30 border-purple-500/40'
                            : 'bg-[#181E2E] border-[#232B3B]'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-gray-500 text-[10px] w-4">{idx + 1}</span>
                          <span className="font-bold text-white">{p.name}</span>
                          {isJoker && <JokerBadge size="xs" />}
                          <span className="text-[10px] text-gray-400">({p.role})</span>
                        </div>
                        <div className="flex items-center gap-1">
                          {isJoker ? (
                            !isInTeamB ? (
                              <button
                                type="button"
                                onClick={() => assignToTeamB(p.id)}
                                className="px-2 py-0.5 rounded text-[10px] bg-purple-950 hover:bg-purple-900 text-purple-300 border border-purple-500/40"
                                title={`Also assign Joker to ${teamBName}`}
                              >
                                + {teamBName}
                              </button>
                            ) : (
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-blue-950/60 text-blue-300 border border-blue-500/30">
                                In Both
                              </span>
                            )
                          ) : (
                            <button
                              type="button"
                              onClick={() => assignToTeamB(p.id)}
                              className="px-2 py-0.5 rounded text-[10px] bg-[#121622] hover:bg-blue-900 text-blue-300 border border-blue-500/30 transition-colors"
                              title={`Move to ${teamBName}`}
                            >
                              → {teamBName}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => unassignFromTeamA(p.id)}
                            className="p-1 text-gray-500 hover:text-red-400"
                            title={`Remove from ${teamAName}`}
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Team B Squad Box */}
            <div className="p-4 rounded-2xl bg-[#0A0D14] border border-blue-500/30 space-y-3">
              <div className="flex items-center justify-between border-b border-[#232B3B] pb-2">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full" style={{ backgroundColor: teamBColor }} />
                  <h3 className="text-xs font-extrabold text-white">{teamBName}</h3>
                </div>
                <span className="text-[11px] font-mono text-blue-400 font-bold">
                  {teamBPlayersList.length} Players
                </span>
              </div>

              {teamBPlayersList.length === 0 ? (
                <div className="p-6 text-center text-xs text-gray-500 italic">
                  No players assigned yet. Click "+ {teamBName}" below or use Random Generator.
                </div>
              ) : (
                <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
                  {teamBPlayersList.map((p, idx) => {
                    const isJoker = jokerPlayerIds.includes(p.id);
                    const isInTeamA = teamAPlayerIds.includes(p.id);

                    return (
                      <div
                        key={p.id}
                        className={`p-2.5 rounded-xl border flex items-center justify-between text-xs ${
                          isJoker
                            ? 'bg-purple-950/30 border-purple-500/40'
                            : 'bg-[#181E2E] border-[#232B3B]'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-gray-500 text-[10px] w-4">{idx + 1}</span>
                          <span className="font-bold text-white">{p.name}</span>
                          {isJoker && <JokerBadge size="xs" />}
                          <span className="text-[10px] text-gray-400">({p.role})</span>
                        </div>
                        <div className="flex items-center gap-1">
                          {isJoker ? (
                            !isInTeamA ? (
                              <button
                                type="button"
                                onClick={() => assignToTeamA(p.id)}
                                className="px-2 py-0.5 rounded text-[10px] bg-purple-950 hover:bg-purple-900 text-purple-300 border border-purple-500/40"
                                title={`Also assign Joker to ${teamAName}`}
                              >
                                + {teamAName}
                              </button>
                            ) : (
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-surface-elevated/60 text-primary-light border border-primary/30">
                                In Both
                              </span>
                            )
                          ) : (
                            <button
                              type="button"
                              onClick={() => assignToTeamA(p.id)}
                              className="px-2 py-0.5 rounded text-[10px] bg-[#121622] hover:bg-primary-hover text-primary-light border border-primary/30 transition-colors"
                              title={`Move to ${teamAName}`}
                            >
                              → {teamAName}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => unassignFromTeamB(p.id)}
                            className="p-1 text-gray-500 hover:text-red-400"
                            title={`Remove from ${teamBName}`}
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* 5. UNASSIGNED POOL PLAYERS LIST */}
          <div className="p-4 rounded-2xl bg-[#181E2E] border border-[#232B3B] space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-gray-300 uppercase tracking-wider flex items-center gap-2">
                <span>Player Pool Registry</span>
                <span className="text-[11px] text-gray-500 font-mono font-normal">
                  ({unassignedPlayers.length} unassigned)
                </span>
              </h3>
              <span className="text-[11px] text-gray-400">
                Designate as <strong className="text-purple-300 font-mono">🃏 JOKER</strong> to play for both teams
              </span>
            </div>

            {unassignedPlayers.length === 0 ? (
              <p className="text-xs text-primary py-3 text-center font-semibold">
                ✓ All available players in the pool have been assigned!
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                {unassignedPlayers.map((p) => {
                  const isJoker = jokerPlayerIds.includes(p.id);

                  return (
                    <div
                      key={p.id}
                      className={`p-3 rounded-xl border flex flex-col justify-between gap-2 text-xs transition-colors ${
                        isJoker
                          ? 'bg-purple-950/40 border-purple-500/50'
                          : 'bg-[#121622] border-[#232B3B]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <p className="font-bold text-white">{p.name}</p>
                            {isJoker && <JokerBadge size="xs" />}
                          </div>
                          <p className="text-[10px] text-gray-400">{p.role}</p>
                        </div>

                        {/* Joker Designation Toggle */}
                        <button
                          type="button"
                          onClick={() => toggleJokerDesignation(p.id)}
                          className={`px-2 py-0.5 rounded text-[10px] font-bold border transition-colors ${
                            isJoker
                              ? 'bg-purple-800 text-white border-purple-400'
                              : 'bg-[#181E2E] text-gray-400 border-[#232B3B] hover:text-purple-300 hover:border-purple-500/40'
                          }`}
                          title={isJoker ? 'Remove Joker role' : 'Designate as Joker (Plays for both teams)'}
                        >
                          {isJoker ? '✓ JOKER' : '+ Joker'}
                        </button>
                      </div>

                      <div className="flex items-center gap-1 pt-1 border-t border-[#232B3B]/60">
                        <button
                          type="button"
                          onClick={() => assignToTeamA(p.id)}
                          className="flex-1 py-1 rounded-lg text-[10px] font-bold bg-surface-elevated hover:bg-emerald-800 text-primary-light border border-primary/40 text-center"
                        >
                          + {teamAName}
                        </button>
                        <button
                          type="button"
                          onClick={() => assignToTeamB(p.id)}
                          className="flex-1 py-1 rounded-lg text-[10px] font-bold bg-blue-950 hover:bg-blue-800 text-blue-300 border border-blue-500/40 text-center"
                        >
                          + {teamBName}
                        </button>
                        {isJoker && (
                          <button
                            type="button"
                            onClick={() => assignToBothTeams(p.id)}
                            className="flex-1 py-1 rounded-lg text-[10px] font-extrabold bg-purple-900 hover:bg-purple-800 text-purple-200 border border-purple-500/60 text-center"
                            title="Assign to both Team A and Team B"
                          >
                            + Both
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-[#232B3B]">
            <button
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#181E2E] text-gray-300 text-xs font-semibold"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
            <button
              onClick={() => {
                if (teamAPlayersList.length < 1 || teamBPlayersList.length < 1) {
                  alert('Please assign at least 1 player to each team.');
                  return;
                }
                setStep(3);
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary text-white font-bold text-sm transition-all"
            >
              <span>Next: Match Settings</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: MATCH SETTINGS */}
      {step === 3 && (
        <div className="p-6 rounded-3xl bg-[#121622] border border-[#232B3B] space-y-5">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <SettingsIcon className="w-5 h-5 text-primary" />
            <span>Step 3: Match Settings & Rules</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                Total Overs per Innings
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={settings.totalOvers}
                onChange={(e) =>
                  setSettings({ ...settings, totalOvers: Number(e.target.value) })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#181E2E] border border-[#232B3B] text-white text-sm outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                Wickets per Innings
              </label>
              <input
                type="number"
                min={1}
                max={Math.max(teamAPlayersList.length, 11)}
                value={settings.wicketsPerInnings}
                onChange={(e) =>
                  setSettings({ ...settings, wicketsPerInnings: Number(e.target.value) })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#181E2E] border border-[#232B3B] text-white text-sm outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                Max Overs per Bowler
              </label>
              <input
                type="number"
                min={1}
                max={50}
                value={settings.maxOversPerBowler}
                onChange={(e) =>
                  setSettings({ ...settings, maxOversPerBowler: Number(e.target.value) })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#181E2E] border border-[#232B3B] text-white text-sm outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                Wide Ball Extra Runs
              </label>
              <input
                type="number"
                min={1}
                value={settings.wideRuns}
                onChange={(e) =>
                  setSettings({ ...settings, wideRuns: Number(e.target.value) })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#181E2E] border border-[#232B3B] text-white text-sm outline-none"
              />
            </div>
          </div>

          {/* Toggles */}
          <div className="space-y-3 pt-2">
            <label className="flex items-center justify-between p-3 rounded-xl bg-[#181E2E] border border-[#232B3B] cursor-pointer">
              <span className="text-xs font-semibold text-gray-200">
                Enable Free-Hit on No-Balls
              </span>
              <input
                type="checkbox"
                checked={settings.isFreeHitEnabled}
                onChange={(e) =>
                  setSettings({ ...settings, isFreeHitEnabled: e.target.checked })
                }
                className="w-4 h-4 accent-primary rounded"
              />
            </label>

            <label className="flex items-center justify-between p-3 rounded-xl bg-[#181E2E] border border-[#232B3B] cursor-pointer">
              <span className="text-xs font-semibold text-gray-200">
                Rebowl Wide Deliveries
              </span>
              <input
                type="checkbox"
                checked={settings.rebowlingWides}
                onChange={(e) =>
                  setSettings({ ...settings, rebowlingWides: e.target.checked })
                }
                className="w-4 h-4 accent-primary rounded"
              />
            </label>

            <label className="flex items-center justify-between p-3 rounded-xl bg-[#181E2E] border border-[#232B3B] cursor-pointer">
              <span className="text-xs font-semibold text-gray-200">
                Rebowl No-Ball Deliveries
              </span>
              <input
                type="checkbox"
                checked={settings.rebowlingNoBalls}
                onChange={(e) =>
                  setSettings({ ...settings, rebowlingNoBalls: e.target.checked })
                }
                className="w-4 h-4 accent-primary rounded"
              />
            </label>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-[#232B3B]">
            <button
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#181E2E] text-gray-300 text-xs font-semibold"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
            <button
              onClick={() => setStep(4)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary text-white font-bold text-sm transition-all"
            >
              <span>Next: Toss & Openers</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 4: TOSS & OPENERS */}
      {step === 4 && (
        <div className="p-6 rounded-3xl bg-[#121622] border border-[#232B3B] space-y-6">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Coins className="w-5 h-5 text-amber-400" />
            <span>Step 4: Toss & Opening Players</span>
          </h2>

          {/* Toss Selection */}
          <div className="p-4 rounded-2xl bg-[#181E2E] border border-[#232B3B] space-y-4">
            <span className="text-xs font-bold text-gray-300 uppercase tracking-wider block">
              Toss Winner
            </span>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setTossWinnerTeam('teamA')}
                className={`p-3 rounded-xl border text-xs font-bold transition-all text-center ${
                  tossWinnerTeam === 'teamA'
                    ? 'bg-primary text-black border-primary'
                    : 'bg-[#121622] text-gray-300 border-[#232B3B]'
                }`}
              >
                {teamAName} ({teamAPlayersList.length} players)
              </button>
              <button
                type="button"
                onClick={() => setTossWinnerTeam('teamB')}
                className={`p-3 rounded-xl border text-xs font-bold transition-all text-center ${
                  tossWinnerTeam === 'teamB'
                    ? 'bg-primary text-black border-primary'
                    : 'bg-[#121622] text-gray-300 border-[#232B3B]'
                }`}
              >
                {teamBName} ({teamBPlayersList.length} players)
              </button>
            </div>

            <span className="text-xs font-bold text-gray-300 uppercase tracking-wider block pt-2">
              Elected To
            </span>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setTossDecision('bat')}
                className={`p-3 rounded-xl border text-xs font-bold transition-all text-center ${
                  tossDecision === 'bat'
                    ? 'bg-primary text-black border-primary'
                    : 'bg-[#121622] text-gray-300 border-[#232B3B]'
                }`}
              >
                🏏 Bat First
              </button>
              <button
                type="button"
                onClick={() => setTossDecision('bowl')}
                className={`p-3 rounded-xl border text-xs font-bold transition-all text-center ${
                  tossDecision === 'bowl'
                    ? 'bg-primary text-black border-primary'
                    : 'bg-[#121622] text-gray-300 border-[#232B3B]'
                }`}
              >
                🎯 Bowl First
              </button>
            </div>
          </div>

          {/* Opening Batters & Bowler */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-primary uppercase tracking-wider">
              Opening Players ({battingTeamName} Batting First)
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                  Striker (Facing First Ball)
                </label>
                <select
                  value={strikerId}
                  onChange={(e) => setStrikerId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#181E2E] border border-[#232B3B] text-white text-sm outline-none"
                >
                  {battingTeamPlayers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} {jokerPlayerIds.includes(p.id) ? '🃏 [JOKER]' : ''} ({p.role})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                  Non-Striker
                </label>
                <select
                  value={nonStrikerId}
                  onChange={(e) => setNonStrikerId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#181E2E] border border-[#232B3B] text-white text-sm outline-none"
                >
                  {battingTeamPlayers
                    .filter((p) => p.id !== strikerId)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} {jokerPlayerIds.includes(p.id) ? '🃏 [JOKER]' : ''} ({p.role})
                      </option>
                    ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                Opening Bowler ({bowlingTeamName})
              </label>
              <select
                value={bowlerId}
                onChange={(e) => setBowlerId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#181E2E] border border-[#232B3B] text-white text-sm outline-none"
              >
                {bowlingTeamPlayers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} {jokerPlayerIds.includes(p.id) ? '🃏 [JOKER]' : ''} ({p.role})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Final Match Summary Box */}
          <div className="p-4 rounded-2xl bg-surface-elevated/40 border border-primary/30 text-xs text-emerald-200 space-y-1.5">
            <p className="font-bold text-primary-light">Match Setup Ready:</p>
            <p>
              {matchName} ({format} - {settings.totalOvers} overs) at {venue}.
            </p>
            <p>
              <strong className="text-white">{teamAName}</strong> ({teamAPlayersList.length} players) vs{' '}
              <strong className="text-white">{teamBName}</strong> ({teamBPlayersList.length} players).
            </p>
            {jokerPlayerIds.length > 0 && (
              <p className="p-2 rounded-xl bg-purple-950/60 border border-purple-500/40 text-purple-200 font-semibold flex items-center gap-1.5">
                <span>🃏</span>
                <span>
                  Designated Joker(s):{' '}
                  <strong className="text-white">
                    {allPlayers
                      .filter((p) => jokerPlayerIds.includes(p.id))
                      .map((p) => p.name)
                      .join(', ')}
                  </strong>{' '}
                  (Eligible to bat, bowl and field for BOTH {teamAName} and {teamBName})
                </span>
              </p>
            )}
            <p>
              Toss won by <strong className="text-white">{tossWinnerTeam === 'teamA' ? teamAName : teamBName}</strong>
              , who chose to <strong className="text-white">{tossDecision}</strong>.
            </p>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-[#232B3B]">
            <button
              onClick={() => setStep(3)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#181E2E] text-gray-300 text-xs font-semibold"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
            <button
              onClick={handleStartMatch}
              disabled={loading}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-primary to-amber-400 hover:from-primary hover:to-amber-300 text-white font-bold text-sm shadow-xl shadow-surface-elevated/60 transition-all active:scale-95"
            >
              <Play className="w-4 h-4 fill-black" />
              <span>{loading ? 'Starting Match...' : 'Start Match & Score'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
