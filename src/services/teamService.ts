import { Team } from '../types/cricket';
import { storageService } from './storageService';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { PlayerService } from './playerService';

export class TeamService {
  public static async getTeams(): Promise<Team[]> {
    // 1. Fetch from Supabase if online
    if (isSupabaseConfigured) {
      try {
        const { data: teamsData, error: teamsError } = await supabase.from('teams').select('*');
        if (!teamsError && teamsData) {
          const allPlayers = await PlayerService.getAllPlayers();
          const teams: Team[] = teamsData.map((t: any) => ({
            id: t.id,
            name: t.name,
            shortName: t.short_name,
            primaryColor: t.primary_color,
            secondaryColor: t.secondary_color,
            logoUrl: t.logo_url || undefined,
            captainId: t.captain_id || undefined,
            wicketkeeperId: t.wicketkeeper_id || undefined,
            players: allPlayers.filter((p) => p.teamId === t.id)
          }));

          // Cache locally
          for (const team of teams) {
            await storageService.saveTeam(team);
          }
          return teams;
        }
      } catch (err) {
        console.warn('Failed to load teams from Supabase, falling back to local:', err);
      }
    }

    const saved = await storageService.getAllTeams();
    return saved || [];
  }

  public static async saveTeam(team: Team): Promise<void> {
    await storageService.saveTeam(team);

    if (isSupabaseConfigured) {
      try {
        await supabase.from('teams').upsert({
          id: team.id,
          name: team.name,
          short_name: team.shortName,
          primary_color: team.primaryColor || '#E11D48',
          secondary_color: team.secondaryColor || '#BE123C',
          captain_id: team.captainId || null,
          wicketkeeper_id: team.wicketkeeperId || null
        });

        // Sync team's players
        if (team.players && team.players.length > 0) {
          for (const p of team.players) {
            await PlayerService.savePlayer({ ...p, teamId: team.id });
          }
        }
      } catch (err) {
        console.warn('Failed to sync team to Supabase:', err);
      }
    }
  }

  public static async deleteTeam(id: string): Promise<void> {
    await storageService.deleteTeam(id);
    if (isSupabaseConfigured) {
      try {
        await supabase.from('teams').delete().eq('id', id);
      } catch (err) {
        console.warn('Failed to delete team from Supabase:', err);
      }
    }
  }

  public static async clearAllTeams(): Promise<void> {
    const teams = await storageService.getAllTeams();
    for (const t of teams) {
      await this.deleteTeam(t.id);
    }
  }

  public static async getTeamById(id: string): Promise<Team | undefined> {
    const teams = await this.getTeams();
    return teams.find((t) => t.id === id);
  }
}
