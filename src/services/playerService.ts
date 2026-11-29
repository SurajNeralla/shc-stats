import { Player, PlayerRole, PlayerCareerStats } from '../types/cricket';
import { storageService } from './storageService';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

function generateUUID(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export class PlayerService {
  public static async getAllPlayers(): Promise<Player[]> {
    // 1. Fetch from cloud Supabase if online
    if (isSupabaseConfigured) {
      try {
        const { data, error } = await supabase.from('players').select('*');
        if (!error && data) {
          const remotePlayers: Player[] = data.map((r: any) => ({
            id: r.id,
            name: r.name,
            shortName: r.short_name || undefined,
            role: r.role,
            jerseyNumber: r.jersey_number || undefined,
            battingStyle: r.batting_style || undefined,
            bowlingStyle: r.bowling_style || undefined,
            teamId: r.team_id || undefined,
            createdAt: r.created_at
          }));

          // Cache fresh remote players locally for offline access
          for (const p of remotePlayers) {
            await storageService.savePlayer(p);
          }
          return remotePlayers;
        }
      } catch (err) {
        console.warn('Failed to load players from Supabase, falling back to local:', err);
      }
    }

    // 2. Fallback to local IndexedDB & LocalStorage
    return await storageService.getAllPlayers();
  }

  public static async savePlayer(player: Player): Promise<void> {
    // 1. Save locally
    await storageService.savePlayer(player);

    // 2. Sync to Supabase cloud
    if (isSupabaseConfigured) {
      try {
        await supabase.from('players').upsert({
          id: player.id,
          name: player.name,
          short_name: player.shortName || player.name.split(' ')[0],
          role: player.role,
          jersey_number: player.jerseyNumber || null,
          batting_style: player.battingStyle || 'Right-hand bat',
          bowling_style: player.bowlingStyle || 'Right-arm fast',
          team_id: player.teamId || null
        });
      } catch (err) {
        console.warn('Failed to sync player to Supabase:', err);
      }
    }
  }

  public static async updatePlayer(player: Player): Promise<void> {
    await this.savePlayer(player);
  }

  public static async updatePlayerStats(
    playerId: string,
    customStats: Partial<PlayerCareerStats>
  ): Promise<Player | null> {
    const players = await this.getAllPlayers();
    const target = players.find((p) => p.id === playerId);
    if (!target) return null;

    const updated: Player = {
      ...target,
      customStats: {
        ...(target.customStats || {}),
        ...customStats
      }
    };
    await this.savePlayer(updated);
    return updated;
  }

  public static async deletePlayer(id: string): Promise<void> {
    await storageService.deletePlayer(id);
    if (isSupabaseConfigured) {
      try {
        await supabase.from('players').delete().eq('id', id);
      } catch (err) {
        console.warn('Failed to delete player from Supabase:', err);
      }
    }
  }

  public static createPlayer(
    name: string,
    role: PlayerRole = 'All-rounder',
    jerseyNumber?: number
  ): Player {
    return {
      id: generateUUID(),
      name: name.trim(),
      role,
      jerseyNumber,
      createdAt: new Date().toISOString()
    };
  }

  /**
   * Randomly splits players into two balanced squads
   */
  public static generateRandomTeams(
    players: Player[],
    balanceRoles: boolean = true
  ): { teamAPlayers: Player[]; teamBPlayers: Player[] } {
    if (!balanceRoles) {
      // Pure Fisher-Yates random shuffle
      const shuffled = [...players].sort(() => Math.random() - 0.5);
      const mid = Math.ceil(shuffled.length / 2);
      return {
        teamAPlayers: shuffled.slice(0, mid),
        teamBPlayers: shuffled.slice(mid)
      };
    }

    // Role-balanced random generator
    const batsmen = players.filter((p) => p.role === 'Batsman').sort(() => Math.random() - 0.5);
    const bowlers = players.filter((p) => p.role === 'Bowler').sort(() => Math.random() - 0.5);
    const allRounders = players.filter((p) => p.role === 'All-rounder').sort(() => Math.random() - 0.5);
    const keepers = players.filter((p) => p.role === 'Wicketkeeper').sort(() => Math.random() - 0.5);

    const teamAPlayers: Player[] = [];
    const teamBPlayers: Player[] = [];

    const distribute = (group: Player[]) => {
      group.forEach((player, idx) => {
        if (teamAPlayers.length <= teamBPlayers.length) {
          teamAPlayers.push(player);
        } else {
          teamBPlayers.push(player);
        }
      });
    };

    distribute(keepers);
    distribute(batsmen);
    distribute(bowlers);
    distribute(allRounders);

    return {
      teamAPlayers,
      teamBPlayers
    };
  }
}

