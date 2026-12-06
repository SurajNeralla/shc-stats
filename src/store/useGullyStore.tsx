import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import {
  BallEvent,
  DismissalType,
  ExtraType,
  Innings,
  Match,
  MatchFormat,
  Player,
  Team,
  Tournament,
  TournamentFixture
} from '../types';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

interface GullyStoreContextType {
  isAdmin: boolean;
  loginAdmin: (email: string, password: string) => boolean;
  logoutAdmin: () => void;
  matches: Match[];
  teams: Team[];
  tournaments: Tournament[];
  activeMatchId: string | null;
  activeMatch: Match | null;
  setActiveMatchId: (id: string | null) => void;
  createTeam: (name: string, playerNames?: string[]) => Team;
  addPlayerToTeam: (teamId: string, playerName: string) => void;
  deleteTeam: (teamId: string) => void;
  startNewMatch: (params: {
    teamAName: string;
    teamBName: string;
    teamAPlayers: string[];
    teamBPlayers: string[];
    commonPlayers?: string[];
    format: MatchFormat;
    overs: number;
    tossWinner: 'A' | 'B';
    tossDecision: 'bat' | 'bowl';
    initialStrikerName?: string;
    initialNonStrikerName?: string;
    initialBowlerName?: string;
    tournamentId?: string;
  }) => Match;
  recordBall: (input: {
    runs: number;
    extraType?: ExtraType;
    isWicket?: boolean;
    dismissalType?: DismissalType;
    fielderId?: string;
    incomingBatterId?: string;
  }) => void;
  undoLastBall: () => void;
  swapStrike: () => void;
  changeBowler: (bowlerId: string) => void;
  changeBatter: (slot: 'striker' | 'nonStriker', playerId: string) => void;
  startSecondInnings: (params?: { strikerId?: string; nonStrikerId?: string; bowlerId?: string }) => void;
  endMatch: () => void;
  deleteMatch: (matchId: string) => void;
  createTournament: (params: {
    name: string;
    kind: 'Tournaments' | 'Series';
    format: MatchFormat;
    overs: number;
    teamIds: string[];
  }) => Tournament;
}

const STORAGE_KEY = 'gully_cricket_scorer_v1';

const GullyStoreContext = createContext<GullyStoreContextType | undefined>(undefined);

function uid(_prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export const GullyStoreProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [matches, setMatches] = useState<Match[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw).matches || [] : [];
    } catch {
      return [];
    }
  });

  const [teams, setTeams] = useState<Team[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw).teams || [] : [];
    } catch {
      return [];
    }
  });

  const [tournaments, setTournaments] = useState<Tournament[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw).tournaments || [] : [];
    } catch {
      return [];
    }
  });

  const [activeMatchId, setActiveMatchId] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean>(() => {
    try {
      return localStorage.getItem('gully_admin_auth') === 'true';
    } catch {
      return false;
    }
  });

  const loginAdmin = (email: string, password: string): boolean => {
    if (email.trim().toLowerCase() === 'admin@shc.com' && password === 'admin') {
      setIsAdmin(true);
      try {
        localStorage.setItem('gully_admin_auth', 'true');
      } catch {}
      return true;
    }
    return false;
  };

  const logoutAdmin = () => {
    setIsAdmin(false);
    try {
      localStorage.removeItem('gully_admin_auth');
    } catch {}
  };

  // Initial load from Supabase cloud
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let mounted = true;

    const syncFromCloud = async () => {
      try {
        const [{ data: remoteTeams }, { data: remoteMatches }] = await Promise.all([
          supabase.from('teams').select('*').order('created_at', { ascending: false }),
          supabase.from('matches').select('*').order('created_at', { ascending: false })
        ]);

        if (!mounted) return;

        if (remoteTeams && remoteTeams.length > 0) {
          const parsedTeams: Team[] = remoteTeams.map((t: any) => ({
            id: t.id,
            name: t.name,
            players: [],
            createdAt: t.created_at
          }));
          setTeams((prev) => {
            const byId = new Map(prev.map((p) => [p.id, p]));
            parsedTeams.forEach((rt) => {
              if (!byId.has(rt.id)) byId.set(rt.id, rt);
            });
            return Array.from(byId.values());
          });
        }

        if (remoteMatches && remoteMatches.length > 0) {
          const parsedMatches: Match[] = remoteMatches
            .filter((m: any) => m.settings && m.settings.gullyMatch)
            .map((m: any) => m.settings.gullyMatch as Match);

          if (parsedMatches.length > 0) {
            setMatches((prev) => {
              const byId = new Map(prev.map((p) => [p.id, p]));
              parsedMatches.forEach((rm) => byId.set(rm.id, rm));
              return Array.from(byId.values()).sort(
                (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
              );
            });
          }
        }
      } catch (err) {
        console.warn('Supabase initial sync skipped:', err);
      }
    };

    syncFromCloud();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ matches, teams, tournaments }));
    } catch {
      // ignore storage quota errors
    }
  }, [matches, teams, tournaments]);

  // Sync teams & matches to Supabase in background
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const syncToCloud = async () => {
      try {
        for (const t of teams) {
          await supabase.from('teams').upsert({
            id: t.id,
            name: t.name,
            short_name: t.name.slice(0, 3).toUpperCase(),
            primary_color: '#10B981'
          });
        }
        for (const m of matches) {
          await supabase.from('matches').upsert({
            id: m.id,
            name: `${m.teamA.name} vs ${m.teamB.name}`,
            venue: 'Gully Ground',
            format: m.format === 'Test' ? 'Test' : 'Custom',
            type: 'Gully Cricket',
            status: m.status,
            team_a_id: m.teamA.id,
            team_b_id: m.teamB.id,
            winner_team_id: m.winnerTeamId || null,
            result_summary: m.resultText || null,
            settings: { gullyMatch: m }
          });
        }
      } catch (err) {
        console.warn('Supabase background sync error:', err);
      }
    };
    syncToCloud();
  }, [matches, teams]);

  const activeMatch = matches.find((m) => m.id === activeMatchId) || null;

  const createTeam = (name: string, playerNames: string[] = []): Team => {
    const cleanName = name.trim();
    const existing = teams.find((t) => t.name.toLowerCase() === cleanName.toLowerCase());
    if (existing) return existing;

    const newTeam: Team = {
      id: uid('team'),
      name: cleanName,
      players: playerNames
        .map((p) => p.trim())
        .filter(Boolean)
        .map((p) => ({ id: uid('p'), name: p })),
      createdAt: new Date().toISOString()
    };
    setTeams((prev) => [newTeam, ...prev]);
    return newTeam;
  };

  const addPlayerToTeam = (teamId: string, playerName: string) => {
    const clean = playerName.trim();
    if (!clean) return;
    setTeams((prev) =>
      prev.map((t) =>
        t.id === teamId
          ? { ...t, players: [...t.players, { id: uid('p'), name: clean }] }
          : t
      )
    );
  };

  const deleteTeam = (teamId: string) => {
    setTeams((prev) => prev.filter((t) => t.id !== teamId));
  };

  const startNewMatch = (params: {
    teamAName: string;
    teamBName: string;
    teamAPlayers: string[];
    teamBPlayers: string[];
    commonPlayers?: string[];
    format: MatchFormat;
    overs: number;
    tossWinner: 'A' | 'B';
    tossDecision: 'bat' | 'bowl';
    initialStrikerName?: string;
    initialNonStrikerName?: string;
    initialBowlerName?: string;
    tournamentId?: string;
  }): Match => {
    const sharedCommonPlayers: Player[] = (params.commonPlayers || [])
      .map((n) => n.trim())
      .filter(Boolean)
      .map((n) => ({ id: uid('p'), name: n, isCommon: true }));

    const ensurePlayers = (names: string[], prefix: string): Player[] => {
      const cleaned = names.map((n) => n.trim()).filter(Boolean);
      const basePlayers: Player[] =
        cleaned.length > 0
          ? cleaned.map((n) => ({ id: uid('p'), name: n }))
          : [
              { id: uid('p'), name: `${prefix} Batter 1` },
              { id: uid('p'), name: `${prefix} Batter 2` },
              { id: uid('p'), name: `${prefix} Bowler 1` }
            ];

      const combined = [...basePlayers, ...sharedCommonPlayers];
      if (combined.length < 2) {
        combined.push({ id: uid('p'), name: `${prefix} Batter 2` });
      }
      return combined;
    };

    const teamA: Team = {
      id: uid('team'),
      name: params.teamAName.trim() || 'Team A',
      players: ensurePlayers(params.teamAPlayers, 'Team A'),
      createdAt: new Date().toISOString()
    };

    const teamB: Team = {
      id: uid('team'),
      name: params.teamBName.trim() || 'Team B',
      players: ensurePlayers(params.teamBPlayers, 'Team B'),
      createdAt: new Date().toISOString()
    };

    // Save teams automatically if not already saved
    setTeams((prev) => {
      const next = [...prev];
      if (!next.some((t) => t.name.toLowerCase() === teamA.name.toLowerCase())) next.unshift(teamA);
      if (!next.some((t) => t.name.toLowerCase() === teamB.name.toLowerCase())) next.unshift(teamB);
      return next;
    });

    const tossWinnerId = params.tossWinner === 'A' ? teamA.id : teamB.id;
    const firstBattingTeam =
      (params.tossWinner === 'A' && params.tossDecision === 'bat') ||
      (params.tossWinner === 'B' && params.tossDecision === 'bowl')
        ? teamA
        : teamB;
    const firstBowlingTeam = firstBattingTeam.id === teamA.id ? teamB : teamA;

    const findPlayerId = (team: Team, name: string | undefined, fallbackIdx: number) => {
      if (name) {
        const found = team.players.find((p) => p.name.toLowerCase() === name.trim().toLowerCase());
        if (found) return found.id;
      }
      return team.players[fallbackIdx]?.id || team.players[0].id;
    };

    const strikerId = findPlayerId(firstBattingTeam, params.initialStrikerName, 0);
    let nonStrikerId = findPlayerId(firstBattingTeam, params.initialNonStrikerName, 1);
    if (nonStrikerId === strikerId && firstBattingTeam.players.length > 1) {
      nonStrikerId = firstBattingTeam.players.find((p) => p.id !== strikerId)?.id || nonStrikerId;
    }
    const bowlerId = findPlayerId(firstBowlingTeam, params.initialBowlerName, 0);

    const innings1: Innings = {
      inningsNumber: 1,
      battingTeamId: firstBattingTeam.id,
      bowlingTeamId: firstBowlingTeam.id,
      totalRuns: 0,
      wickets: 0,
      legalBalls: 0,
      balls: [],
      strikerId,
      nonStrikerId,
      bowlerId,
      isCompleted: false
    };

    const newMatch: Match = {
      id: uid('match'),
      format: params.format,
      overs: params.format === 'Test' ? 90 : params.overs,
      teamA,
      teamB,
      tossWinnerId,
      tossDecision: params.tossDecision,
      status: 'live',
      currentInnings: 1,
      innings1,
      tournamentId: params.tournamentId,
      createdAt: new Date().toISOString()
    };

    setMatches((prev) => [newMatch, ...prev]);
    setActiveMatchId(newMatch.id);
    return newMatch;
  };

  const updateActiveMatch = (updater: (m: Match) => Match) => {
    setMatches((prev) => prev.map((m) => (m.id === activeMatchId ? updater(m) : m)));
  };

  const recordBall = (input: {
    runs: number;
    extraType?: ExtraType;
    isWicket?: boolean;
    dismissalType?: DismissalType;
    fielderId?: string;
    incomingBatterId?: string;
  }) => {
    if (!activeMatch || activeMatch.status === 'completed') return;

    updateActiveMatch((m) => {
      const innKey = m.currentInnings === 1 ? 'innings1' : 'innings2';
      const inn = m[innKey];
      if (!inn || inn.isCompleted) return m;

      const extraType = input.extraType || 'none';
      const isLegal = extraType !== 'wide' && extraType !== 'noBall';
      const extraRuns = extraType === 'wide' || extraType === 'noBall' ? 1 : 0;
      const totalBallRuns = input.runs + extraRuns;

      const over = Math.floor(inn.legalBalls / 6);
      const ballNum = (inn.legalBalls % 6) + (isLegal ? 1 : 0);

      const newBall: BallEvent = {
        id: uid('ball'),
        over,
        ball: ballNum,
        strikerId: inn.strikerId,
        nonStrikerId: inn.nonStrikerId,
        bowlerId: inn.bowlerId,
        runs: input.runs,
        extraType,
        extraRuns,
        isLegal,
        isWicket: Boolean(input.isWicket),
        dismissalType: input.dismissalType,
        fielderId: input.fielderId,
        dismissedPlayerId: input.isWicket ? inn.strikerId : undefined,
        timestamp: Date.now()
      };

      const nextLegalBalls = inn.legalBalls + (isLegal ? 1 : 0);
      const nextRuns = inn.totalRuns + totalBallRuns;
      const nextWickets = inn.wickets + (input.isWicket ? 1 : 0);

      let nextStriker = inn.strikerId;
      let nextNonStriker = inn.nonStrikerId;

      if (input.isWicket && input.incomingBatterId) {
        nextStriker = input.incomingBatterId;
      } else if (input.runs % 2 === 1) {
        nextStriker = inn.nonStrikerId;
        nextNonStriker = inn.strikerId;
      }

      if (isLegal && nextLegalBalls % 6 === 0) {
        const tmp = nextStriker;
        nextStriker = nextNonStriker;
        nextNonStriker = tmp;
      }

      const battingTeam = inn.battingTeamId === m.teamA.id ? m.teamA : m.teamB;
      const maxWickets = Math.max(1, battingTeam.players.length - 1);
      const maxBalls = m.overs * 6;
      const target = m.innings1.totalRuns + 1;

      const isAllOut = nextWickets >= maxWickets;
      const isOversDone = m.format === 'Limited overs' && nextLegalBalls >= maxBalls;
      const isTargetChased = m.currentInnings === 2 && nextRuns >= target;

      const updatedInn: Innings = {
        ...inn,
        totalRuns: nextRuns,
        wickets: nextWickets,
        legalBalls: nextLegalBalls,
        balls: [...inn.balls, newBall],
        strikerId: nextStriker,
        nonStrikerId: nextNonStriker,
        isCompleted: isAllOut || isOversDone || isTargetChased
      };

      let nextStatus = m.status;
      let winnerTeamId = m.winnerTeamId;
      let resultText = m.resultText;

      if (m.currentInnings === 2 && updatedInn.isCompleted) {
        nextStatus = 'completed';
        const chasingTeam = updatedInn.battingTeamId === m.teamA.id ? m.teamA : m.teamB;
        const defendingTeam = updatedInn.bowlingTeamId === m.teamA.id ? m.teamA : m.teamB;

        if (updatedInn.totalRuns >= target) {
          const wktsLeft = Math.max(1, maxWickets - updatedInn.wickets);
          winnerTeamId = chasingTeam.id;
          resultText = `${chasingTeam.name} won by ${wktsLeft} wicket${wktsLeft === 1 ? '' : 's'}`;
        } else if (updatedInn.totalRuns === m.innings1.totalRuns) {
          resultText = 'Match Tied';
        } else {
          const runDiff = m.innings1.totalRuns - updatedInn.totalRuns;
          winnerTeamId = defendingTeam.id;
          resultText = `${defendingTeam.name} won by ${runDiff} run${runDiff === 1 ? '' : 's'}`;
        }
      }

      return {
        ...m,
        [innKey]: updatedInn,
        status: nextStatus,
        winnerTeamId,
        resultText
      };
    });
  };

  const undoLastBall = () => {
    if (!activeMatch) return;
    updateActiveMatch((m) => {
      // If in 2nd innings with 0 balls bowled, revert to 1st innings and undo its last ball
      if (m.currentInnings === 2 && (!m.innings2 || m.innings2.balls.length === 0)) {
        const inn1 = m.innings1;
        if (inn1.balls.length === 0) {
          return {
            ...m,
            currentInnings: 1,
            innings1: { ...inn1, isCompleted: false },
            innings2: undefined,
            status: 'live',
            winnerTeamId: undefined,
            resultText: undefined
          };
        }
        const last = inn1.balls[inn1.balls.length - 1];
        const remaining = inn1.balls.slice(0, -1);
        return {
          ...m,
          currentInnings: 1,
          innings1: {
            ...inn1,
            totalRuns: Math.max(0, inn1.totalRuns - (last.runs + last.extraRuns)),
            wickets: Math.max(0, inn1.wickets - (last.isWicket ? 1 : 0)),
            legalBalls: Math.max(0, inn1.legalBalls - (last.isLegal ? 1 : 0)),
            balls: remaining,
            strikerId: last.strikerId,
            nonStrikerId: last.nonStrikerId,
            bowlerId: last.bowlerId,
            isCompleted: false
          },
          innings2: undefined,
          status: 'live',
          winnerTeamId: undefined,
          resultText: undefined
        };
      }

      const innKey = m.currentInnings === 1 ? 'innings1' : 'innings2';
      const inn = m[innKey];
      if (!inn || inn.balls.length === 0) return m;

      const last = inn.balls[inn.balls.length - 1];
      const remaining = inn.balls.slice(0, -1);

      const updatedInn: Innings = {
        ...inn,
        totalRuns: Math.max(0, inn.totalRuns - (last.runs + last.extraRuns)),
        wickets: Math.max(0, inn.wickets - (last.isWicket ? 1 : 0)),
        legalBalls: Math.max(0, inn.legalBalls - (last.isLegal ? 1 : 0)),
        balls: remaining,
        strikerId: last.strikerId,
        nonStrikerId: last.nonStrikerId,
        bowlerId: last.bowlerId,
        isCompleted: false
      };

      return {
        ...m,
        [innKey]: updatedInn,
        status: 'live',
        winnerTeamId: undefined,
        resultText: undefined
      };
    });
  };

  const swapStrike = () => {
    if (!activeMatch) return;
    updateActiveMatch((m) => {
      const innKey = m.currentInnings === 1 ? 'innings1' : 'innings2';
      const inn = m[innKey];
      if (!inn) return m;
      return {
        ...m,
        [innKey]: {
          ...inn,
          strikerId: inn.nonStrikerId,
          nonStrikerId: inn.strikerId
        }
      };
    });
  };

  const changeBowler = (bowlerId: string) => {
    if (!activeMatch) return;
    updateActiveMatch((m) => {
      const innKey = m.currentInnings === 1 ? 'innings1' : 'innings2';
      const inn = m[innKey];
      if (!inn) return m;
      return {
        ...m,
        [innKey]: { ...inn, bowlerId }
      };
    });
  };

  const changeBatter = (slot: 'striker' | 'nonStriker', playerId: string) => {
    if (!activeMatch) return;
    updateActiveMatch((m) => {
      const innKey = m.currentInnings === 1 ? 'innings1' : 'innings2';
      const inn = m[innKey];
      if (!inn) return m;
      return {
        ...m,
        [innKey]: {
          ...inn,
          strikerId: slot === 'striker' ? playerId : inn.strikerId,
          nonStrikerId: slot === 'nonStriker' ? playerId : inn.nonStrikerId
        }
      };
    });
  };

  const startSecondInnings = (params?: {
    strikerId?: string;
    nonStrikerId?: string;
    bowlerId?: string;
  }) => {
    if (!activeMatch || activeMatch.currentInnings === 2) return;
    updateActiveMatch((m) => {
      const secondBat = m.innings1.bowlingTeamId === m.teamA.id ? m.teamA : m.teamB;
      const secondBowl = m.innings1.battingTeamId === m.teamA.id ? m.teamA : m.teamB;

      const strikerId = params?.strikerId || secondBat.players[0].id;
      let nonStrikerId = params?.nonStrikerId || secondBat.players[1]?.id || strikerId;
      if (nonStrikerId === strikerId && secondBat.players.length > 1) {
        nonStrikerId = secondBat.players.find((p) => p.id !== strikerId)?.id || nonStrikerId;
      }
      const bowlerId = params?.bowlerId || secondBowl.players[0].id;

      const innings2: Innings = {
        inningsNumber: 2,
        battingTeamId: secondBat.id,
        bowlingTeamId: secondBowl.id,
        totalRuns: 0,
        wickets: 0,
        legalBalls: 0,
        balls: [],
        strikerId,
        nonStrikerId,
        bowlerId,
        isCompleted: false
      };

      return {
        ...m,
        currentInnings: 2,
        innings1: { ...m.innings1, isCompleted: true },
        innings2
      };
    });
  };

  const endMatch = () => {
    if (!activeMatch) return;
    updateActiveMatch((m) => {
      let winnerTeamId = m.winnerTeamId;
      let resultText = m.resultText || 'Match Completed';

      if (m.innings2) {
        const chasing = m.innings2.battingTeamId === m.teamA.id ? m.teamA : m.teamB;
        const defending = m.innings2.bowlingTeamId === m.teamA.id ? m.teamA : m.teamB;
        if (m.innings2.totalRuns > m.innings1.totalRuns) {
          winnerTeamId = chasing.id;
          resultText = `${chasing.name} won`;
        } else if (m.innings2.totalRuns < m.innings1.totalRuns) {
          winnerTeamId = defending.id;
          resultText = `${defending.name} won`;
        } else {
          resultText = 'Match Tied';
        }
      } else {
        const bat = m.innings1.battingTeamId === m.teamA.id ? m.teamA : m.teamB;
        winnerTeamId = bat.id;
        resultText = `${bat.name} won`;
      }

      return {
        ...m,
        status: 'completed',
        winnerTeamId,
        resultText
      };
    });
  };

  const deleteMatch = (matchId: string) => {
    setMatches((prev) => prev.filter((m) => m.id !== matchId));
    if (activeMatchId === matchId) {
      setActiveMatchId(null);
    }
    if (isSupabaseConfigured) {
      supabase
        .from('matches')
        .delete()
        .eq('id', matchId)
        .then(({ error }) => {
          if (error) console.warn('Supabase delete match error:', error);
        });
    }
  };

  const createTournament = (params: {
    name: string;
    kind: 'Tournaments' | 'Series';
    format: MatchFormat;
    overs: number;
    teamIds: string[];
  }): Tournament => {
    const fixtures: TournamentFixture[] = [];
    for (let i = 0; i < params.teamIds.length; i++) {
      for (let j = i + 1; j < params.teamIds.length; j++) {
        fixtures.push({
          id: uid('fix'),
          teamAId: params.teamIds[i],
          teamBId: params.teamIds[j],
          status: 'upcoming'
        });
      }
    }

    const newT: Tournament = {
      id: uid('tour'),
      name: params.name.trim(),
      kind: params.kind,
      format: params.format,
      overs: params.overs,
      teamIds: params.teamIds,
      fixtures,
      createdAt: new Date().toISOString()
    };

    setTournaments((prev) => [newT, ...prev]);
    return newT;
  };

  return (
    <GullyStoreContext.Provider
      value={{
        isAdmin,
        loginAdmin,
        logoutAdmin,
        matches,
        teams,
        tournaments,
        activeMatchId,
        activeMatch,
        setActiveMatchId,
        createTeam,
        addPlayerToTeam,
        deleteTeam,
        startNewMatch,
        recordBall,
        undoLastBall,
        swapStrike,
        changeBowler,
        changeBatter,
        startSecondInnings,
        endMatch,
        deleteMatch,
        createTournament
      }}
    >
      {children}
    </GullyStoreContext.Provider>
  );
};

export const useGullyStore = () => {
  const ctx = useContext(GullyStoreContext);
  if (!ctx) throw new Error('useGullyStore must be used within GullyStoreProvider');
  return ctx;
};
