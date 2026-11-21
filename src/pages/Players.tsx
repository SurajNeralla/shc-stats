import React, { useState, useEffect } from 'react';
import { Player, PlayerRole, PlayerCareerStats } from '../types/cricket';
import { PlayerService } from '../services/playerService';
import { useCricket } from '../context/CricketContext';
import {
  UserCheck,
  Search,
  Plus,
  Trash2,
  X,
  Pencil,
  BarChart3,
  Shield
} from 'lucide-react';
import { StatisticsCalculator } from '../engine/statisticsCalculator';
import { EditPlayerModal } from '../components/admin/EditPlayerModal';
import { EditPlayerStatsModal } from '../components/admin/EditPlayerStatsModal';
import { JokerBadge } from '../components/common/JokerBadge';

export const Players: React.FC = () => {
  const {
    allMatches,
    isAdmin,
    switchUserRole,
    updatePlayer,
    updatePlayerStats,
    deletePlayer
  } = useCricket();

  const [players, setPlayers] = useState<Player[]>([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [selectedPlayer, setSelectedPlayer] = useState<any | null>(null);

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingPlayer, setEditingPlayer] = useState<Player | null>(null);
  const [editingStatsPlayer, setEditingStatsPlayer] = useState<{
    player: Player;
    currentStats: PlayerCareerStats;
  } | null>(null);

  // New Player Form
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState<PlayerRole>('All-rounder');
  const [newJersey, setNewJersey] = useState<number | undefined>();

  useEffect(() => {
    loadPlayers();
  }, []);

  const loadPlayers = async () => {
    const list = await PlayerService.getAllPlayers();
    setPlayers(list);
  };

  const handleCreatePlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;

    const p = PlayerService.createPlayer(newName, newRole, newJersey);
    await PlayerService.savePlayer(p);
    await loadPlayers();
    setShowAddModal(false);
    setNewName('');
    setNewJersey(undefined);
  };

  const handleDeletePlayer = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (confirm('Permanently delete this player from the registry?')) {
      await deletePlayer(id);
      await loadPlayers();
      if (selectedPlayer?.player?.id === id) {
        setSelectedPlayer(null);
      }
    }
  };

  // Raw event-calculated stats
  const rawCareerStats: Record<string, PlayerCareerStats> = {};
  for (const m of allMatches) {
    const agg = StatisticsCalculator.calculateAggregatedStats(m);
    for (const pId of Object.keys(agg)) {
      if (!rawCareerStats[pId]) {
        rawCareerStats[pId] = {
          matches: 0,
          runs: 0,
          balls: 0,
          fours: 0,
          sixes: 0,
          highest: 0,
          wickets: 0,
          runsConceded: 0,
          legalBalls: 0
        };
      }
      const st = agg[pId];
      rawCareerStats[pId].matches += 1;
      rawCareerStats[pId].runs += st.runs;
      rawCareerStats[pId].balls += st.ballsFaced;
      rawCareerStats[pId].fours += st.fours;
      rawCareerStats[pId].sixes += st.sixes;
      if (st.highestScore > rawCareerStats[pId].highest) {
        rawCareerStats[pId].highest = st.highestScore;
      }
      rawCareerStats[pId].wickets += st.wickets;
      rawCareerStats[pId].runsConceded += st.runsConceded;
      rawCareerStats[pId].legalBalls += st.legalBallsBowled;
    }
  }

  // Effective stats (merging custom stats with raw stats)
  const getEffectiveStats = (player: Player): PlayerCareerStats => {
    const raw = rawCareerStats[player.id] || {
      matches: 0,
      runs: 0,
      balls: 0,
      fours: 0,
      sixes: 0,
      highest: 0,
      wickets: 0,
      runsConceded: 0,
      legalBalls: 0
    };

    if (player.customStats) {
      return {
        matches: (player.customStats.matches ?? 0) + raw.matches,
        runs: (player.customStats.runs ?? 0) + raw.runs,
        balls: (player.customStats.balls ?? 0) + raw.balls,
        fours: (player.customStats.fours ?? 0) + raw.fours,
        sixes: (player.customStats.sixes ?? 0) + raw.sixes,
        highest: Math.max(player.customStats.highest ?? 0, raw.highest),
        wickets: (player.customStats.wickets ?? 0) + raw.wickets,
        runsConceded: (player.customStats.runsConceded ?? 0) + raw.runsConceded,
        legalBalls: (player.customStats.legalBalls ?? 0) + raw.legalBalls
      };
    }
    return raw;
  };

  const filteredPlayers = players.filter((p) => {
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase());
    const matchesRole = roleFilter === 'all' || p.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-20 md:pb-8">
      {/* Header & Admin Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-surface-card border border-border-custom shadow-lg">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-surface-elevated border border-border-custom flex items-center justify-center text-primary">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white font-display uppercase tracking-wider">
              Player Pool Registry
            </h2>
            <p className="text-[11px] text-text-muted">
              Master pool of cricket players available to be selected for any match
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {/* Quick Admin Toggle */}
          <button
            onClick={() => switchUserRole(isAdmin ? 'scorer' : 'admin')}
            title="Toggle Admin Rights to edit profiles and player statistics"
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
              isAdmin
                ? 'bg-primary/10 border-primary text-primary'
                : 'bg-surface-elevated border-border-custom text-text-muted hover:text-white'
            }`}
          >
            <Shield className={`w-3.5 h-3.5 ${isAdmin ? 'text-primary' : 'text-text-muted'}`} />
            <span>{isAdmin ? 'Admin Mode: ON' : 'Enable Admin Rights'}</span>
          </button>

          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-xs shadow-md shadow-primary/25 transition-all active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Register Player</span>
          </button>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="p-4 rounded-2xl bg-surface-card border border-border-custom shadow-sm flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-text-subtle absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search players by name..."
            className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-surface-elevated border border-border-custom text-white text-xs outline-none focus:border-primary placeholder:text-text-subtle transition-colors"
          />
        </div>

        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-surface-elevated border border-border-custom text-text-muted text-xs outline-none focus:border-primary w-full sm:w-auto"
        >
          <option value="all">All Roles</option>
          <option value="Batsman">Batsman</option>
          <option value="Bowler">Bowler</option>
          <option value="All-rounder">All-rounder</option>
          <option value="Wicketkeeper">Wicketkeeper</option>
        </select>
      </div>

      {/* Players Grid */}
      {filteredPlayers.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-surface-card border border-border-custom space-y-3">
          <UserCheck className="w-10 h-10 text-text-subtle mx-auto" />
          <p className="text-white text-sm font-semibold">No players found in registry.</p>
          <p className="text-text-muted text-xs max-w-sm mx-auto">
            Add players here or directly when creating a match. Players remain in the pool until added to teams.
          </p>
          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-md shadow-primary/25"
          >
            + Register First Player
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPlayers.map((player) => {
            const stats = getEffectiveStats(player);
            const strikeRate =
              stats.balls > 0 ? ((stats.runs / stats.balls) * 100).toFixed(1) : '0.0';
            const econ =
              stats.legalBalls > 0
                ? ((stats.runsConceded / stats.legalBalls) * 6).toFixed(2)
                : '0.00';
            const hasCustomStats = !!player.customStats;
            const isJokerPlayer = allMatches.some((m) => m.jokerPlayerIds?.includes(player.id));

            return (
              <div
                key={player.id}
                onClick={() => setSelectedPlayer({ player, stats, strikeRate, econ })}
                className="p-4 rounded-2xl bg-surface-card border border-border-custom hover:border-primary/40 transition-all space-y-3 cursor-pointer shadow-md group relative"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-surface-elevated border border-border-custom flex items-center justify-center text-xs font-bold text-primary shadow-sm">
                      {player.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h3 className="text-xs font-bold text-white group-hover:text-primary transition-colors">
                          {player.name}
                        </h3>
                        {isJokerPlayer && <JokerBadge size="xs" />}
                        {hasCustomStats && (
                          <span
                            title="Admin custom stats override active"
                            className="text-[9px] px-1 rounded bg-surface-elevated border border-primary/40 text-primary font-bold"
                          >
                            Custom
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-text-muted">
                        {player.role}
                        {player.battingStyle ? ` • ${player.battingStyle}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {player.jerseyNumber !== undefined && (
                      <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-surface-elevated border border-border-custom text-primary">
                        #{player.jerseyNumber}
                      </span>
                    )}

                    {/* Admin Actions */}
                    {isAdmin && (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingPlayer(player);
                          }}
                          className="p-1.5 rounded-lg bg-surface-elevated hover:bg-border-custom text-text-muted hover:text-white transition-colors"
                          title="Admin: Edit Player Info"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingStatsPlayer({ player, currentStats: stats });
                          }}
                          className="p-1.5 rounded-lg bg-surface-elevated hover:bg-border-custom text-text-muted hover:text-white transition-colors"
                          title="Admin: Edit Career Stats"
                        >
                          <BarChart3 className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={(e) => handleDeletePlayer(player.id, e)}
                          className="p-1.5 rounded-lg bg-surface-elevated hover:bg-primary/20 text-text-muted hover:text-primary transition-colors"
                          title="Admin: Delete Player"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Quick stats row */}
                <div className="grid grid-cols-4 gap-2 pt-2 border-t border-border-custom/60 text-center text-xs font-mono">
                  <div>
                    <p className="text-[9px] text-text-subtle font-sans uppercase">Runs</p>
                    <p className="font-bold text-white">{stats.runs}</p>
                  </div>
                  <div>
                    <p className="text-[9px] text-text-subtle font-sans uppercase">SR</p>
                    <p className="font-bold text-primary">{strikeRate}</p>
                  </div>
                  <div>
                    <p className="text-[9px] text-text-subtle font-sans uppercase">Wkts</p>
                    <p className="font-bold text-primary">{stats.wickets}</p>
                  </div>
                  <div>
                    <p className="text-[9px] text-text-subtle font-sans uppercase">HS</p>
                    <p className="font-bold text-text-muted">{stats.highest}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Player Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <form
            onSubmit={handleCreatePlayer}
            className="w-full max-w-md rounded-2xl bg-surface-card border border-border-custom p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-border-custom pb-3">
              <h3 className="text-sm font-bold text-white uppercase font-display tracking-wider">
                Register Player to Pool
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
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
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Rahul Sharma"
                className="w-full px-3 py-2 rounded-xl bg-surface-elevated border border-border-custom text-white text-xs outline-none focus:border-primary placeholder:text-text-subtle"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-text mb-1 font-mono uppercase text-[11px]">
                  Primary Role
                </label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as PlayerRole)}
                  className="w-full px-3 py-2 rounded-xl bg-surface-elevated border border-border-custom text-white text-xs outline-none focus:border-primary"
                >
                  <option value="All-rounder">All-rounder</option>
                  <option value="Batsman">Batsman</option>
                  <option value="Bowler">Bowler</option>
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
                  value={newJersey || ''}
                  onChange={(e) => setNewJersey(Number(e.target.value) || undefined)}
                  placeholder="Optional"
                  className="w-full px-3 py-2 rounded-xl bg-surface-elevated border border-border-custom text-white text-xs outline-none focus:border-primary"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-border-custom">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 rounded-xl bg-surface-elevated text-text-muted hover:text-white text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-xs shadow-md shadow-primary/25"
              >
                Register Player
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Admin: Edit Player Modal */}
      {editingPlayer && (
        <EditPlayerModal
          player={editingPlayer}
          isOpen={!!editingPlayer}
          onClose={() => setEditingPlayer(null)}
          onSave={async (updated) => {
            await updatePlayer(updated);
            await loadPlayers();
            setEditingPlayer(null);
            if (selectedPlayer?.player?.id === updated.id) {
              setSelectedPlayer({
                ...selectedPlayer,
                player: updated
              });
            }
          }}
        />
      )}

      {/* Admin: Edit Player Stats Modal */}
      {editingStatsPlayer && (
        <EditPlayerStatsModal
          player={editingStatsPlayer.player}
          currentStats={editingStatsPlayer.currentStats}
          isOpen={!!editingStatsPlayer}
          onClose={() => setEditingStatsPlayer(null)}
          onSave={async (pId, customStats) => {
            await updatePlayerStats(pId, customStats);
            await loadPlayers();
            setEditingStatsPlayer(null);
            if (selectedPlayer?.player?.id === pId) {
              const updatedPlayer = (await PlayerService.getAllPlayers()).find((p) => p.id === pId);
              if (updatedPlayer) {
                const newStats = getEffectiveStats(updatedPlayer);
                const strikeRate =
                  newStats.balls > 0 ? ((newStats.runs / newStats.balls) * 100).toFixed(1) : '0.0';
                const econ =
                  newStats.legalBalls > 0
                    ? ((newStats.runsConceded / newStats.legalBalls) * 6).toFixed(2)
                    : '0.00';
                setSelectedPlayer({
                  player: updatedPlayer,
                  stats: newStats,
                  strikeRate,
                  econ
                });
              }
            }
          }}
        />
      )}

      {/* Player Detail Modal */}
      {selectedPlayer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-surface-card border border-border-custom p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-border-custom pb-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-surface-elevated border border-border-custom flex items-center justify-center text-sm font-bold text-primary">
                  {selectedPlayer.player.name.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    {selectedPlayer.player.name}
                  </h3>
                  <p className="text-xs text-text-muted">
                    Role: {selectedPlayer.player.role}
                    {selectedPlayer.player.jerseyNumber && ` • #${selectedPlayer.player.jerseyNumber}`}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedPlayer(null)}
                className="text-text-muted hover:text-white p-1 rounded-lg bg-surface-elevated"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Admin Quick Action Strip in Modal */}
            {isAdmin && (
              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-surface-subtle border border-border-custom">
                <span className="text-[11px] font-bold text-primary flex items-center gap-1">
                  <Shield className="w-3.5 h-3.5 text-primary" />
                  Admin:
                </span>
                <div className="flex items-center gap-1.5 ml-auto">
                  <button
                    onClick={() => {
                      setEditingPlayer(selectedPlayer.player);
                    }}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-elevated hover:bg-border-custom border border-border-custom text-text-muted hover:text-white text-xs font-semibold"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>Edit Profile</span>
                  </button>
                  <button
                    onClick={() => {
                      setEditingStatsPlayer({
                        player: selectedPlayer.player,
                        currentStats: selectedPlayer.stats
                      });
                    }}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-elevated hover:bg-border-custom border border-border-custom text-text-muted hover:text-white text-xs font-semibold"
                  >
                    <BarChart3 className="w-3 h-3" />
                    <span>Edit Stats</span>
                  </button>
                </div>
              </div>
            )}

            {/* Career Batting Card */}
            <div className="p-4 rounded-xl bg-surface-subtle border border-border-custom space-y-2">
              <span className="text-xs font-bold text-primary uppercase tracking-wider block font-mono">
                Career Batting Record ({selectedPlayer.stats.matches} Matches)
              </span>
              <div className="grid grid-cols-4 gap-2 text-center text-xs font-mono">
                <div className="p-2 rounded-xl bg-surface-elevated">
                  <p className="text-[10px] text-text-subtle font-sans uppercase">Runs</p>
                  <p className="font-bold text-white text-sm">{selectedPlayer.stats.runs}</p>
                </div>
                <div className="p-2 rounded-xl bg-surface-elevated">
                  <p className="text-[10px] text-text-subtle font-sans uppercase">Balls</p>
                  <p className="font-bold text-text-muted text-sm">{selectedPlayer.stats.balls}</p>
                </div>
                <div className="p-2 rounded-xl bg-surface-elevated">
                  <p className="text-[10px] text-text-subtle font-sans uppercase">SR</p>
                  <p className="font-bold text-primary text-sm">{selectedPlayer.strikeRate}</p>
                </div>
                <div className="p-2 rounded-xl bg-surface-elevated">
                  <p className="text-[10px] text-text-subtle font-sans uppercase">HS</p>
                  <p className="font-bold text-white text-sm">{selectedPlayer.stats.highest}</p>
                </div>
              </div>
              <div className="flex items-center justify-between text-xs text-text-muted px-1 pt-1 font-mono">
                <span>Fours: <strong className="text-white">{selectedPlayer.stats.fours}</strong></span>
                <span>Sixes: <strong className="text-white">{selectedPlayer.stats.sixes}</strong></span>
              </div>
            </div>

            {/* Career Bowling Card */}
            <div className="p-4 rounded-xl bg-surface-subtle border border-border-custom space-y-2">
              <span className="text-xs font-bold text-primary uppercase tracking-wider block font-mono">
                Career Bowling Record
              </span>
              <div className="grid grid-cols-3 gap-2 text-center text-xs font-mono">
                <div className="p-2 rounded-xl bg-surface-elevated">
                  <p className="text-[10px] text-text-subtle font-sans uppercase">Wickets</p>
                  <p className="font-bold text-primary text-sm">{selectedPlayer.stats.wickets}</p>
                </div>
                <div className="p-2 rounded-xl bg-surface-elevated">
                  <p className="text-[10px] text-text-subtle font-sans uppercase">Runs</p>
                  <p className="font-bold text-white text-sm">{selectedPlayer.stats.runsConceded}</p>
                </div>
                <div className="p-2 rounded-xl bg-surface-elevated">
                  <p className="text-[10px] text-text-subtle font-sans uppercase">Economy</p>
                  <p className="font-bold text-white text-sm">{selectedPlayer.econ}</p>
                </div>
              </div>
            </div>

            <button
              onClick={() => setSelectedPlayer(null)}
              className="w-full py-2.5 rounded-xl bg-surface-elevated hover:bg-border-custom text-white font-bold text-xs transition-colors"
            >
              Close Profile
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
