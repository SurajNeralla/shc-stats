import React, { useState, useEffect } from 'react';
import { Team, Player, PlayerRole } from '../types/cricket';
import { TeamService } from '../services/teamService';
import { Users, Plus, UserPlus, X, Trash2 } from 'lucide-react';

export const Teams: React.FC = () => {
  const [teams, setTeams] = useState<Team[]>([]);
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);

  // New team modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');
  const [newShortName, setNewShortName] = useState('');
  const [newColor, setNewColor] = useState('#E11D48');

  // Add player modal
  const [showAddPlayerModal, setShowAddPlayerModal] = useState(false);
  const [playerName, setPlayerName] = useState('');
  const [playerRole, setPlayerRole] = useState<PlayerRole>('Batsman');
  const [jerseyNumber, setJerseyNumber] = useState<number>(10);

  useEffect(() => {
    loadTeams();
  }, []);

  const loadTeams = async () => {
    const list = await TeamService.getTeams();
    setTeams(list);
    if (!selectedTeam && list.length > 0) {
      setSelectedTeam(list[0]);
    } else if (selectedTeam) {
      const stillExists = list.find((t) => t.id === selectedTeam.id);
      setSelectedTeam(stillExists || (list.length > 0 ? list[0] : null));
    }
  };

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeamName.trim()) return;

    const newTeam: Team = {
      id: `team_${Date.now()}`,
      name: newTeamName.trim(),
      shortName: newShortName.trim() || newTeamName.slice(0, 3).toUpperCase(),
      primaryColor: newColor,
      players: []
    };

    await TeamService.saveTeam(newTeam);
    await loadTeams();
    setSelectedTeam(newTeam);
    setShowCreateModal(false);
    setNewTeamName('');
    setNewShortName('');
  };

  const handleDeleteTeam = async (teamId: string) => {
    if (confirm('Are you sure you want to delete this team?')) {
      await TeamService.deleteTeam(teamId);
      await loadTeams();
    }
  };

  const handleAddPlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeam || !playerName.trim()) return;

    const newPlayer: Player = {
      id: `p_${Date.now()}`,
      name: playerName.trim(),
      role: playerRole,
      jerseyNumber,
      teamId: selectedTeam.id
    };

    const updatedTeam = {
      ...selectedTeam,
      players: [...selectedTeam.players, newPlayer]
    };

    await TeamService.saveTeam(updatedTeam);
    setSelectedTeam(updatedTeam);
    await loadTeams();
    setShowAddPlayerModal(false);
    setPlayerName('');
  };

  const handleRemovePlayer = async (playerId: string) => {
    if (!selectedTeam) return;
    const updatedTeam = {
      ...selectedTeam,
      players: selectedTeam.players.filter((p) => p.id !== playerId)
    };
    await TeamService.saveTeam(updatedTeam);
    setSelectedTeam(updatedTeam);
    await loadTeams();
  };

  const handleClearSquad = async () => {
    if (!selectedTeam) return;
    if (confirm(`Remove all players from ${selectedTeam.name}?`)) {
      const updatedTeam = {
        ...selectedTeam,
        players: [],
        captainId: undefined,
        wicketkeeperId: undefined
      };
      await TeamService.saveTeam(updatedTeam);
      setSelectedTeam(updatedTeam);
      await loadTeams();
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-20 md:pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-surface-card border border-border-custom shadow-lg">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-surface-elevated border border-border-custom flex items-center justify-center text-primary">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white font-display uppercase tracking-wider">
              Team Management
            </h2>
            <p className="text-[11px] text-text-muted">
              Create and manage cricket squads, logos, colors and player rosters
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-xs shadow-md shadow-primary/25 transition-all self-start sm:self-auto active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>Create New Team</span>
        </button>
      </div>

      {/* Main Teams layout */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Teams List */}
        <div className="space-y-2">
          <h3 className="text-xs font-bold text-text-muted uppercase tracking-wider mb-2 font-mono">
            Available Teams ({teams.length})
          </h3>
          <div className="space-y-2">
            {teams.length === 0 ? (
              <div className="p-8 text-center rounded-2xl bg-surface-card border border-border-custom text-text-muted text-xs">
                No teams created yet. Click "+ Create New Team" above.
              </div>
            ) : (
              teams.map((t) => {
                const isSelected = selectedTeam?.id === t.id;
                return (
                  <div
                    key={t.id}
                    onClick={() => setSelectedTeam(t)}
                    className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex items-center justify-between ${
                      isSelected
                        ? 'bg-surface-elevated border-primary/60 shadow-lg'
                        : 'bg-surface-card border-border-custom hover:bg-surface-elevated/50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shadow"
                        style={{ backgroundColor: t.primaryColor || '#E11D48' }}
                      >
                        {t.shortName?.slice(0, 2) || 'TM'}
                      </span>
                      <div>
                        <p className="text-xs font-bold text-white">{t.name}</p>
                        <p className="text-[10px] text-text-muted">{t.players.length} Players</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-mono text-primary font-bold">
                        {t.shortName}
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteTeam(t.id);
                        }}
                        className="p-1 rounded text-text-subtle hover:text-primary transition-colors"
                        title="Delete Team"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Selected Team Squad Details */}
        <div className="md:col-span-2">
          {selectedTeam ? (
            <div className="p-5 rounded-2xl bg-surface-card border border-border-custom space-y-5 shadow-xl">
              <div className="flex items-center justify-between border-b border-border-custom pb-4">
                <div className="flex items-center gap-3">
                  <span
                    className="w-12 h-12 rounded-2xl flex items-center justify-center text-base font-extrabold text-white shadow-md"
                    style={{ backgroundColor: selectedTeam.primaryColor || '#E11D48' }}
                  >
                    {selectedTeam.shortName}
                  </span>
                  <div>
                    <h3 className="text-base font-extrabold text-white">{selectedTeam.name}</h3>
                    <p className="text-xs text-text-muted">
                      Roster: {selectedTeam.players.length} registered players
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {selectedTeam.players.length > 0 && (
                    <button
                      onClick={handleClearSquad}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-surface-elevated hover:bg-primary/20 border border-border-custom text-text-muted hover:text-primary text-xs font-semibold transition-colors"
                      title="Remove all players from this squad"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Clear Squad</span>
                    </button>
                  )}
                  <button
                    onClick={() => setShowAddPlayerModal(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors shadow-sm"
                  >
                    <UserPlus className="w-3.5 h-3.5 text-white" />
                    <span>Add Player</span>
                  </button>
                </div>
              </div>

              {/* Squad list */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-text-muted uppercase tracking-wider font-mono">
                  Squad Roster
                </h4>
                {selectedTeam.players.length === 0 ? (
                  <div className="p-8 text-center rounded-2xl bg-surface-subtle border border-border-custom space-y-2">
                    <p className="text-xs text-text-muted">No players in this squad yet.</p>
                    <button
                      onClick={() => setShowAddPlayerModal(true)}
                      className="px-3.5 py-1.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-sm transition-all"
                    >
                      + Add First Player
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {selectedTeam.players.map((p, idx) => (
                      <div
                        key={p.id}
                        className="p-3 rounded-xl bg-surface-subtle border border-border-custom flex items-center justify-between text-xs group"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-text-subtle text-[11px] w-4">
                            {idx + 1}
                          </span>
                          <div>
                            <p className="font-bold text-white">{p.name}</p>
                            <p className="text-[10px] text-text-muted">{p.role}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {p.jerseyNumber && (
                            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-surface-elevated text-primary border border-border-custom">
                              #{p.jerseyNumber}
                            </span>
                          )}
                          <button
                            onClick={() => handleRemovePlayer(p.id)}
                            className="p-1 rounded-lg text-text-subtle hover:text-primary transition-colors"
                            title="Remove player"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="p-12 text-center rounded-2xl bg-surface-card border border-border-custom text-text-muted text-xs">
              Select a team or create a new one to view its squad roster.
            </div>
          )}
        </div>
      </div>

      {/* Create Team Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <form
            onSubmit={handleCreateTeam}
            className="w-full max-w-md rounded-2xl bg-surface-card border border-border-custom p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-border-custom pb-3">
              <h3 className="text-sm font-bold text-white uppercase font-display tracking-wider">
                Create New Team
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1 rounded-lg bg-surface-elevated text-text-muted hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-text mb-1 font-mono uppercase text-[11px]">
                Team Name
              </label>
              <input
                type="text"
                required
                value={newTeamName}
                onChange={(e) => setNewTeamName(e.target.value)}
                placeholder="e.g. Mumbai Kings"
                className="w-full px-3 py-2 rounded-xl bg-surface-elevated border border-border-custom text-white text-xs outline-none focus:border-primary placeholder:text-text-subtle"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-text mb-1 font-mono uppercase text-[11px]">
                  Short Code (3-4 Letters)
                </label>
                <input
                  type="text"
                  maxLength={4}
                  value={newShortName}
                  onChange={(e) => setNewShortName(e.target.value.toUpperCase())}
                  placeholder="e.g. MK"
                  className="w-full px-3 py-2 rounded-xl bg-surface-elevated border border-border-custom text-white text-xs outline-none uppercase font-mono focus:border-primary placeholder:text-text-subtle"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-text mb-1 font-mono uppercase text-[11px]">
                  Team Color
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={newColor}
                    onChange={(e) => setNewColor(e.target.value)}
                    className="w-9 h-9 rounded-xl bg-transparent cursor-pointer border border-border-custom"
                  />
                  <span className="text-xs font-mono text-text-muted">{newColor}</span>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-border-custom">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 rounded-xl bg-surface-elevated text-text-muted hover:text-white text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-xs shadow-md shadow-primary/25"
              >
                Create Team
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Player Modal */}
      {showAddPlayerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <form
            onSubmit={handleAddPlayer}
            className="w-full max-w-md rounded-2xl bg-surface-card border border-border-custom p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-border-custom pb-3">
              <h3 className="text-sm font-bold text-white uppercase font-display tracking-wider">
                Add Player to {selectedTeam?.name}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddPlayerModal(false)}
                className="p-1 rounded-lg bg-surface-elevated text-text-muted hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-text mb-1 font-mono uppercase text-[11px]">
                Player Full Name
              </label>
              <input
                type="text"
                required
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="e.g. V. Sharma"
                className="w-full px-3 py-2 rounded-xl bg-surface-elevated border border-border-custom text-white text-xs outline-none focus:border-primary placeholder:text-text-subtle"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-text mb-1 font-mono uppercase text-[11px]">
                  Playing Role
                </label>
                <select
                  value={playerRole}
                  onChange={(e) => setPlayerRole(e.target.value as PlayerRole)}
                  className="w-full px-3 py-2 rounded-xl bg-surface-elevated border border-border-custom text-white text-xs outline-none focus:border-primary"
                >
                  <option value="Batsman">Batsman</option>
                  <option value="Bowler">Bowler</option>
                  <option value="All-rounder">All-rounder</option>
                  <option value="Wicketkeeper">Wicketkeeper</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-text mb-1 font-mono uppercase text-[11px]">
                  Jersey Number
                </label>
                <input
                  type="number"
                  min={1}
                  max={999}
                  value={jerseyNumber}
                  onChange={(e) => setJerseyNumber(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-surface-elevated border border-border-custom text-white text-xs outline-none focus:border-primary"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-border-custom">
              <button
                type="button"
                onClick={() => setShowAddPlayerModal(false)}
                className="px-4 py-2 rounded-xl bg-surface-elevated text-text-muted hover:text-white text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-xs shadow-md shadow-primary/25"
              >
                Add Player
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
