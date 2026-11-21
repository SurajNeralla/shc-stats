import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { BallEvent, Match, Player, Team, UserProfile } from '../types/cricket';

interface CricketDB extends DBSchema {
  matches: {
    key: string;
    value: Match;
    indexes: { 'by-status': string; 'by-date': string };
  };
  teams: {
    key: string;
    value: Team;
  };
  players: {
    key: string;
    value: Player;
  };
  syncQueue: {
    key: string;
    value: {
      id: string;
      matchId: string;
      event: BallEvent;
      action: 'insert' | 'update' | 'delete';
      timestamp: number;
    };
  };
}

const DB_NAME = 'skyhigh_cricket_db';
const DB_VERSION = 1;

class StorageService {
  private dbPromise: Promise<IDBPDatabase<CricketDB>> | null = null;

  private async getDB(): Promise<IDBPDatabase<CricketDB>> {
    if (!this.dbPromise) {
      this.dbPromise = openDB<CricketDB>(DB_NAME, DB_VERSION, {
        upgrade(db) {
          if (!db.objectStoreNames.contains('matches')) {
            const matchStore = db.createObjectStore('matches', { keyPath: 'id' });
            matchStore.createIndex('by-status', 'status');
            matchStore.createIndex('by-date', 'date');
          }
          if (!db.objectStoreNames.contains('teams')) {
            db.createObjectStore('teams', { keyPath: 'id' });
          }
          if (!db.objectStoreNames.contains('players')) {
            db.createObjectStore('players', { keyPath: 'id' });
          }
          if (!db.objectStoreNames.contains('syncQueue')) {
            db.createObjectStore('syncQueue', { keyPath: 'id' });
          }
        }
      });
    }
    return this.dbPromise;
  }

  // Matches
  public async saveMatch(match: Match): Promise<void> {
    try {
      const db = await this.getDB();
      await db.put('matches', match);
    } catch (err) {
      console.warn('IDB saveMatch fallback to localStorage', err);
      localStorage.setItem(`match_${match.id}`, JSON.stringify(match));
    }
  }

  public async getMatch(id: string): Promise<Match | null> {
    try {
      const db = await this.getDB();
      const match = await db.get('matches', id);
      if (match) return match;
    } catch (err) {
      console.warn('IDB getMatch error', err);
    }
    const local = localStorage.getItem(`match_${id}`);
    return local ? JSON.parse(local) : null;
  }

  public async getAllMatches(): Promise<Match[]> {
    try {
      const db = await this.getDB();
      const matches = await db.getAll('matches');
      if (matches.length > 0) return matches;
    } catch (err) {
      console.warn('IDB getAllMatches error', err);
    }
    const matches: Match[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('match_')) {
        try {
          matches.push(JSON.parse(localStorage.getItem(key) || ''));
        } catch {}
      }
    }
    return matches;
  }

  public async deleteMatch(id: string): Promise<void> {
    try {
      const db = await this.getDB();
      await db.delete('matches', id);
    } catch {}
    localStorage.removeItem(`match_${id}`);
  }

  // Teams
  public async saveTeam(team: Team): Promise<void> {
    try {
      const db = await this.getDB();
      await db.put('teams', team);
    } catch {}
    localStorage.setItem(`team_${team.id}`, JSON.stringify(team));
  }

  public async getAllTeams(): Promise<Team[]> {
    try {
      const db = await this.getDB();
      const teams = await db.getAll('teams');
      if (teams.length > 0) return teams;
    } catch {}
    const teams: Team[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('team_')) {
        try {
          teams.push(JSON.parse(localStorage.getItem(key) || ''));
        } catch {}
      }
    }
    return teams;
  }

  // Players
  public async savePlayer(player: Player): Promise<void> {
    try {
      const db = await this.getDB();
      await db.put('players', player);
    } catch {}
    localStorage.setItem(`player_${player.id}`, JSON.stringify(player));
  }

  public async deletePlayer(id: string): Promise<void> {
    try {
      const db = await this.getDB();
      await db.delete('players', id);
    } catch {}
    localStorage.removeItem(`player_${id}`);
  }

  public async getAllPlayers(): Promise<Player[]> {
    try {
      const db = await this.getDB();
      const list = await db.getAll('players');
      if (list && list.length > 0) return list;
    } catch {}
    const players: Player[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('player_')) {
        try {
          players.push(JSON.parse(localStorage.getItem(key) || ''));
        } catch {}
      }
    }
    return players;
  }

  public async deleteTeam(id: string): Promise<void> {
    try {
      const db = await this.getDB();
      await db.delete('teams', id);
    } catch {}
    localStorage.removeItem(`team_${id}`);
  }

  // Clear entire database (matches, teams, players, syncQueue)
  public async clearEntireDatabase(): Promise<void> {
    try {
      const db = await this.getDB();
      await db.clear('matches');
      await db.clear('teams');
      await db.clear('players');
      await db.clear('syncQueue');
    } catch (err) {
      console.warn('IDB clearEntireDatabase error', err);
    }

    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (
        key &&
        (key.startsWith('match_') ||
          key.startsWith('team_') ||
          key.startsWith('player_') ||
          key.startsWith('skyhigh_'))
      ) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
    localStorage.setItem('skyhigh_db_cleared_clean_v2', 'true');
  }

  // Clear all players from the database
  public async clearAllPlayers(): Promise<void> {
    try {
      const db = await this.getDB();
      // Clear players store
      await db.clear('players');

      // Clear players from all saved teams
      const teams = await db.getAll('teams');
      for (const team of teams) {
        team.players = [];
        team.captainId = undefined;
        team.wicketkeeperId = undefined;
        await db.put('teams', team);
      }

      // Clear all existing matches as they contain old players
      await db.clear('matches');
      await db.clear('syncQueue');
    } catch (err) {
      console.warn('IDB clearAllPlayers error', err);
    }

    // Clear from localStorage
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && (key.startsWith('match_') || key.startsWith('player_'))) {
        keysToRemove.push(key);
      }
      if (key && key.startsWith('team_')) {
        try {
          const t = JSON.parse(localStorage.getItem(key) || '{}');
          t.players = [];
          t.captainId = undefined;
          t.wicketkeeperId = undefined;
          localStorage.setItem(key, JSON.stringify(t));
        } catch {}
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
    localStorage.setItem('skyhigh_players_purged_v1', 'true');
  }

  // Sync Queue (for offline ball events)
  public async queueSyncEvent(
    matchId: string,
    event: BallEvent,
    action: 'insert' | 'update' | 'delete'
  ): Promise<void> {
    try {
      const db = await this.getDB();
      await db.put('syncQueue', {
        id: `${event.id}_${action}_${Date.now()}`,
        matchId,
        event,
        action,
        timestamp: Date.now()
      });
    } catch (err) {
      console.warn('Queue sync error', err);
    }
  }

  public async getSyncQueue() {
    try {
      const db = await this.getDB();
      return await db.getAll('syncQueue');
    } catch {
      return [];
    }
  }

  public async clearSyncItem(id: string): Promise<void> {
    try {
      const db = await this.getDB();
      await db.delete('syncQueue', id);
    } catch {}
  }
}

export const storageService = new StorageService();

