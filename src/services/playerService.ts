import { Player, PlayerRole, PlayerCareerStats } from '../types/cricket';
import { storageService } from './storageService';

export class PlayerService {
  public static async getAllPlayers(): Promise<Player[]> {
    return await storageService.getAllPlayers();
  }

  public static async savePlayer(player: Player): Promise<void> {
    await storageService.savePlayer(player);
  }

  public static async updatePlayer(player: Player): Promise<void> {
    await storageService.savePlayer(player);
  }

  public static async updatePlayerStats(
    playerId: string,
    customStats: Partial<PlayerCareerStats>
  ): Promise<Player | null> {
    const players = await storageService.getAllPlayers();
    const target = players.find((p) => p.id === playerId);
    if (!target) return null;

    const updated: Player = {
      ...target,
      customStats: {
        ...(target.customStats || {}),
        ...customStats
      }
    };
    await storageService.savePlayer(updated);
    return updated;
  }

  public static async deletePlayer(id: string): Promise<void> {
    await storageService.deletePlayer(id);
  }

  public static createPlayer(
    name: string,
    role: PlayerRole = 'All-rounder',
    jerseyNumber?: number
  ): Player {
    return {
      id: `p_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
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

