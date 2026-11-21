import { Team } from '../types/cricket';
import { storageService } from './storageService';

export class TeamService {
  public static async getTeams(): Promise<Team[]> {
    const saved = await storageService.getAllTeams();
    return saved || [];
  }

  public static async saveTeam(team: Team): Promise<void> {
    await storageService.saveTeam(team);
  }

  public static async deleteTeam(id: string): Promise<void> {
    await storageService.deleteTeam(id);
  }

  public static async clearAllTeams(): Promise<void> {
    const teams = await storageService.getAllTeams();
    for (const t of teams) {
      await storageService.deleteTeam(t.id);
    }
  }

  public static async getTeamById(id: string): Promise<Team | undefined> {
    const teams = await this.getTeams();
    return teams.find((t) => t.id === id);
  }
}
