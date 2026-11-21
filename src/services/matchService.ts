import { Match, MatchFormat, MatchSettings, MatchType, TossDecision, Team } from '../types/cricket';
import { storageService } from './storageService';
import { CricketScoringEngine } from '../engine/cricketScoringEngine';
import { TeamService } from './teamService';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

export interface CreateMatchParams {
  name: string;
  tournamentName?: string;
  venue: string;
  date: string;
  format: MatchFormat;
  type: MatchType;
  teamA: Team;
  teamB: Team;
  playingXI_A: string[];
  playingXI_B: string[];
  jokerPlayerIds?: string[];
  settings: MatchSettings;
  tossWinnerId: string;
  tossDecision: TossDecision;
  strikerId: string;
  nonStrikerId: string;
  bowlerId: string;
}

export class MatchService {
  public static async createMatch(params: CreateMatchParams): Promise<Match> {
    const id = `match_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

    // Innings 1 Batting Team
    const tossWinnerBatting = params.tossDecision === 'bat';
    const inn1BattingTeam = (
      tossWinnerBatting
        ? params.tossWinnerId === params.teamA.id
        : params.tossWinnerId !== params.teamA.id
    )
      ? params.teamA
      : params.teamB;
    const inn1BowlingTeam = inn1BattingTeam.id === params.teamA.id ? params.teamB : params.teamA;

    const initialMatch: Match = {
      id,
      name: params.name,
      tournamentName: params.tournamentName || 'Skyhigh Cricket League',
      venue: params.venue,
      date: params.date,
      format: params.format,
      type: params.type,
      status: 'live',
      teamA: params.teamA,
      teamB: params.teamB,
      playingXI_A: params.playingXI_A,
      playingXI_B: params.playingXI_B,
      jokerPlayerIds: params.jokerPlayerIds || [],
      settings: params.settings,
      tossWinnerId: params.tossWinnerId,
      tossDecision: params.tossDecision,
      currentInningsNumber: 1,
      innings1: {
        id: `inn_${id}_1`,
        matchId: id,
        inningsNumber: 1,
        battingTeamId: inn1BattingTeam.id,
        bowlingTeamId: inn1BowlingTeam.id,
        totalRuns: 0,
        totalWickets: 0,
        legalDeliveries: 0,
        oversFormatted: '0.0',
        currentOverDeliveries: [],
        currentStrikerId: params.strikerId,
        currentNonStrikerId: params.nonStrikerId,
        currentBowlerId: params.bowlerId,
        battingStats: {},
        bowlingStats: {},
        fallOfWickets: [],
        partnerships: [],
        currentPartnership: null,
        oversSummaries: [],
        extrasBreakdown: { wides: 0, noBalls: 0, byes: 0, legByes: 0, penalties: 0, total: 0 },
        isCompleted: false,
        isFreeHitActive: false
      },
      ballEvents: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const readyMatch = CricketScoringEngine.rebuildMatchState(initialMatch);
    await storageService.saveMatch(readyMatch);

    // If Supabase is connected, attempt sync to cloud
    if (isSupabaseConfigured) {
      try {
        await supabase.from('matches').insert({
          id: readyMatch.id,
          name: readyMatch.name,
          tournament_name: readyMatch.tournamentName,
          venue: readyMatch.venue,
          date: readyMatch.date,
          format: readyMatch.format,
          type: readyMatch.type,
          status: readyMatch.status,
          team_a_id: readyMatch.teamA.id,
          team_b_id: readyMatch.teamB.id,
          toss_winner_id: readyMatch.tossWinnerId,
          toss_decision: readyMatch.tossDecision,
          settings: readyMatch.settings
        });
      } catch (err) {
        console.warn('Cloud sync error (running offline-first)', err);
      }
    }

    return readyMatch;
  }

  public static async getMatch(id: string): Promise<Match | null> {
    return await storageService.getMatch(id);
  }

  public static async saveMatch(match: Match): Promise<void> {
    await storageService.saveMatch(match);
  }

  public static async updateMatch(id: string, updates: Partial<Match>): Promise<Match | null> {
    const existing = await storageService.getMatch(id);
    if (!existing) return null;
    const updated: Match = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString()
    };
    await storageService.saveMatch(updated);
    if (isSupabaseConfigured) {
      try {
        await supabase
          .from('matches')
          .update({
            name: updated.name,
            tournament_name: updated.tournamentName,
            venue: updated.venue,
            date: updated.date,
            status: updated.status,
            settings: updated.settings
          })
          .eq('id', id);
      } catch (err) {
        console.warn('Supabase updateMatch error', err);
      }
    }
    return updated;
  }

  public static async deleteMatch(id: string): Promise<void> {
    await storageService.deleteMatch(id);
    if (isSupabaseConfigured) {
      try {
        await supabase.from('matches').delete().eq('id', id);
      } catch (err) {
        console.warn('Supabase deleteMatch error', err);
      }
    }
  }

  public static async getAllMatches(): Promise<Match[]> {
    const matches = await storageService.getAllMatches();
    return (matches || []).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }

  private static async seedSampleMatches(): Promise<Match[]> {
    const teams = await TeamService.getTeams();
    const teamA = teams[0]; // Bangalore
    const teamB = teams[1]; // Chennai

    // Seed a live match
    const liveMatch = await this.createMatch({
      name: 'Skyhigh Championship T20 Derby',
      tournamentName: 'Skyhigh Champions Trophy',
      venue: 'M. Chinnaswamy Stadium, Bengaluru',
      date: new Date().toISOString().split('T')[0],
      format: 'T20',
      type: 'Leather Ball',
      teamA,
      teamB,
      playingXI_A: teamA.players.map((p) => p.id),
      playingXI_B: teamB.players.map((p) => p.id),
      settings: {
        totalOvers: 20,
        wicketsPerInnings: 10,
        maxOversPerBowler: 4,
        wideRuns: 1,
        noBallRuns: 1,
        isFreeHitEnabled: true,
        rebowlingWides: true,
        rebowlingNoBalls: true
      },
      tossWinnerId: teamA.id,
      tossDecision: 'bat',
      strikerId: teamA.players[0].id,
      nonStrikerId: teamA.players[1].id,
      bowlerId: teamB.players[6].id // Deepak Chahar
    });

    // Score a couple of overs into liveMatch to make it active and lively
    let m = liveMatch;
    // Ball 1: 4 runs by Virat
    m = CricketScoringEngine.recordDelivery(m, {
      strikerId: teamA.players[0].id,
      nonStrikerId: teamA.players[1].id,
      bowlerId: teamB.players[6].id,
      batterRuns: 4,
      extraType: 'none',
      isWicket: false
    }).updatedMatch;

    // Ball 2: 1 run
    m = CricketScoringEngine.recordDelivery(m, {
      strikerId: teamA.players[0].id,
      nonStrikerId: teamA.players[1].id,
      bowlerId: teamB.players[6].id,
      batterRuns: 1,
      extraType: 'none',
      isWicket: false
    }).updatedMatch;

    // Ball 3: Faf hits 6!
    m = CricketScoringEngine.recordDelivery(m, {
      strikerId: teamA.players[1].id,
      nonStrikerId: teamA.players[0].id,
      bowlerId: teamB.players[6].id,
      batterRuns: 6,
      extraType: 'none',
      isWicket: false
    }).updatedMatch;

    // Ball 4: Dot
    m = CricketScoringEngine.recordDelivery(m, {
      strikerId: teamA.players[1].id,
      nonStrikerId: teamA.players[0].id,
      bowlerId: teamB.players[6].id,
      batterRuns: 0,
      extraType: 'none',
      isWicket: false
    }).updatedMatch;

    // Ball 5: Wide ball
    m = CricketScoringEngine.recordDelivery(m, {
      strikerId: teamA.players[1].id,
      nonStrikerId: teamA.players[0].id,
      bowlerId: teamB.players[6].id,
      batterRuns: 0,
      extraType: 'wide',
      extraRuns: 1,
      isWicket: false
    }).updatedMatch;

    // Ball 5 (rebowled): 2 runs
    m = CricketScoringEngine.recordDelivery(m, {
      strikerId: teamA.players[1].id,
      nonStrikerId: teamA.players[0].id,
      bowlerId: teamB.players[6].id,
      batterRuns: 2,
      extraType: 'none',
      isWicket: false
    }).updatedMatch;

    // Ball 6: 1 run (completes over 1)
    m = CricketScoringEngine.recordDelivery(m, {
      strikerId: teamA.players[1].id,
      nonStrikerId: teamA.players[0].id,
      bowlerId: teamB.players[6].id,
      batterRuns: 1,
      extraType: 'none',
      isWicket: false
    }).updatedMatch;

    await storageService.saveMatch(m);
    return [m];
  }
}

