import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Match, UserProfile, BallEvent, Player, PlayerCareerStats } from '../types/cricket';
import { CricketScoringEngine } from '../engine/cricketScoringEngine';
import { DeliveryInput } from '../engine/eventValidator';
import { MatchService } from '../services/matchService';
import { PlayerService } from '../services/playerService';
import { AuthService } from '../services/authService';
import { storageService } from '../services/storageService';
import { soundService } from '../services/soundService';
import { MilestoneDetector, MilestoneEvent } from '../engine/milestoneDetector';
import { DLSCalculator } from '../engine/dlsCalculator';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import confetti from 'canvas-confetti';

interface CricketContextType {
  activeMatch: Match | null;
  setActiveMatch: (match: Match | null) => void;
  loadMatchById: (id: string) => Promise<Match | null>;
  allMatches: Match[];
  refreshMatches: () => Promise<void>;
  deleteMatch: (matchId: string) => Promise<void>;
  updateMatch: (matchId: string, updates: Partial<Match>) => Promise<Match | null>;
  updatePlayer: (player: Player) => Promise<void>;
  updatePlayerStats: (playerId: string, customStats: Partial<PlayerCareerStats>) => Promise<void>;
  deletePlayer: (playerId: string) => Promise<void>;
  recordBall: (input: DeliveryInput, incomingBatterId?: string) => Promise<void>;
  undoBall: () => Promise<void>;
  editBall: (ballId: string, updates: Partial<BallEvent>) => Promise<void>;
  deleteBall: (ballId: string) => Promise<void>;
  swapStriker: () => Promise<void>;
  changeBowler: (bowlerId: string) => Promise<void>;
  endMatch: (winnerTeamId?: string, customReason?: string) => Promise<void>;
  completedMatchAnnouncement: Match | null;
  dismissWinnerAnnouncement: () => void;
  startSecondInnings: (strikerId: string, nonStrikerId: string, bowlerId: string) => Promise<void>;
  applyDLSTarget: (revisedOvers: number, wicketsLost: number, oversBowled: number) => Promise<void>;
  clearAllPlayersDatabase: () => Promise<void>;
  clearEntireDatabase: () => Promise<void>;
  deleteTeam: (teamId: string) => Promise<void>;
  activeMilestone: MilestoneEvent | null;
  dismissMilestone: () => void;
  currentUser: UserProfile;
  switchUserRole: (role: 'admin' | 'creator' | 'scorer' | 'spectator') => void;
  isAdmin: boolean;
  isOnline: boolean;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  isAudioMuted: boolean;
  toggleAudio: () => void;
}

const CricketContext = createContext<CricketContextType | undefined>(undefined);

export const CricketProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [activeMatch, setActiveMatchState] = useState<Match | null>(null);
  const [allMatches, setAllMatches] = useState<Match[]>([]);
  const [currentUser, setCurrentUser] = useState<UserProfile>(AuthService.getCurrentUser());
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [isAudioMuted, setIsAudioMuted] = useState<boolean>(soundService.getMuted());
  const [activeMilestone, setActiveMilestone] = useState<MilestoneEvent | null>(null);
  const [completedMatchAnnouncement, setCompletedMatchAnnouncement] = useState<Match | null>(null);

  // Network online/offline listener
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      storageService.getSyncQueue().then((items) => {
        if (items.length > 0) {
          console.log(`Synchronizing ${items.length} queued events online...`);
          for (const item of items) {
            storageService.clearSyncItem(item.id);
          }
        }
      });
    };

    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Initial load of matches & player database check
  const refreshMatches = async () => {
    try {
      // Auto-purge all data once to start completely clean as requested
      if (!localStorage.getItem('skyhigh_db_cleared_clean_v2')) {
        await storageService.clearEntireDatabase();
      }

      const matches = await MatchService.getAllMatches();
      setAllMatches(matches);
      if (!activeMatch && matches.length > 0) {
        const live = matches.find((m) => m.status === 'live') || matches[0];
        setActiveMatchState(live);
      } else if (matches.length === 0) {
        setActiveMatchState(null);
      }
    } catch (err) {
      console.error('Failed to load matches', err);
    }
  };

  const clearEntireDatabase = async () => {
    await storageService.clearEntireDatabase();
    if (isSupabaseConfigured) {
      try {
        const tables = ['ball_events', 'innings', 'match_players', 'matches', 'team_players', 'players', 'teams'];
        for (const t of tables) {
          await supabase.from(t).delete().neq('id', '00000000-0000-0000-0000-000000000000');
        }
      } catch (e) {
        console.warn('Could not wipe remote supabase:', e);
      }
    }
    setActiveMatchState(null);
    setAllMatches([]);
    await refreshMatches();
  };

  const deleteTeam = async (teamId: string) => {
    await storageService.deleteTeam(teamId);
  };

  const clearAllPlayersDatabase = async () => {
    await storageService.clearAllPlayers();
    setActiveMatchState(null);
    setAllMatches([]);
    await refreshMatches();
  };

  useEffect(() => {
    refreshMatches();
  }, []);

  const loadMatchById = async (id: string): Promise<Match | null> => {
    const match = await MatchService.getMatch(id);
    if (match) {
      setActiveMatchState(match);
    }
    return match;
  };

  const setActiveMatch = (match: Match | null) => {
    setActiveMatchState(match);
    if (match) {
      MatchService.saveMatch(match);
    }
  };

  // Ball Delivery Recording
  const recordBall = async (input: DeliveryInput, incomingBatterId?: string) => {
    if (!activeMatch) return;

    try {
      const prevMatchCopy = JSON.parse(JSON.stringify(activeMatch));
      const { updatedMatch, newEvent } = CricketScoringEngine.recordDelivery(
        activeMatch,
        input,
        incomingBatterId
      );

      setActiveMatchState(updatedMatch);
      await MatchService.saveMatch(updatedMatch);

      // Offline sync queue
      await storageService.queueSyncEvent(activeMatch.id, newEvent, 'insert');

      // Stadium Audio Effects
      if (input.isWicket) {
        soundService.playWicketSound();
      } else if (input.batterRuns === 6) {
        soundService.playBoundarySound(true);
      } else if (input.batterRuns === 4) {
        soundService.playBoundarySound(false);
      } else if (input.extraType === 'noBall') {
        soundService.playFreeHitSiren();
      }

      // Check Landmark Milestones (50, 100, Hat-Trick, 5W, Maiden)
      const milestone = MilestoneDetector.detectMilestone(prevMatchCopy, updatedMatch, newEvent);
      if (milestone) {
        setActiveMilestone(milestone);
        soundService.playMilestoneCelebration();
      }

      // Celebration confetti on boundary or match win
      if (input.batterRuns === 6) {
        confetti({ particleCount: 40, spread: 60, origin: { y: 0.8 } });
      }
      if (updatedMatch.result?.isCompleted) {
        confetti({ particleCount: 120, spread: 100, origin: { y: 0.6 } });
        soundService.playMilestoneCelebration();
        setCompletedMatchAnnouncement(updatedMatch);
      }

      // Update in matches list
      setAllMatches((prev) =>
        prev.map((m) => (m.id === updatedMatch.id ? updatedMatch : m))
      );
    } catch (err: any) {
      alert(`Scoring Error: ${err.message || err}`);
    }
  };

  // Undo Ball
  const undoBall = async () => {
    if (!activeMatch) return;
    const updated = CricketScoringEngine.undoLastDelivery(activeMatch);
    setActiveMatchState(updated);
    await MatchService.saveMatch(updated);
    setAllMatches((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
  };

  // Edit Ball
  const editBall = async (ballId: string, updates: Partial<BallEvent>) => {
    if (!activeMatch) return;
    const updated = CricketScoringEngine.editDelivery(activeMatch, ballId, updates);
    setActiveMatchState(updated);
    await MatchService.saveMatch(updated);
    setAllMatches((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
  };

  // Delete Ball
  const deleteBall = async (ballId: string) => {
    if (!activeMatch) return;
    const updated = CricketScoringEngine.deleteDelivery(activeMatch, ballId);
    setActiveMatchState(updated);
    await MatchService.saveMatch(updated);
    setAllMatches((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
  };

  // Swap striker
  const swapStriker = async () => {
    if (!activeMatch) return;
    const updated = CricketScoringEngine.swapStriker(activeMatch);
    setActiveMatchState(updated);
    await MatchService.saveMatch(updated);
  };

  // Change bowler
  const changeBowler = async (bowlerId: string) => {
    if (!activeMatch) return;
    const updated = CricketScoringEngine.changeBowler(activeMatch, bowlerId);
    setActiveMatchState(updated);
    await MatchService.saveMatch(updated);
    setAllMatches((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
  };

  // End match manually (winning team at current game position is the winner)
  const endMatch = async (winnerTeamId?: string, customReason?: string) => {
    if (!activeMatch) return;
    const inn1 = activeMatch.innings1;
    const inn2 = activeMatch.innings2;
    const teamA = activeMatch.teamA;
    const teamB = activeMatch.teamB;

    let winnerId = winnerTeamId;
    let winnerName = '';
    let margin = '';
    let summary = '';

    if (winnerId) {
      const winnerTeam = teamA.id === winnerId ? teamA : teamB;
      winnerName = winnerTeam.name;
      margin = customReason || 'Match awarded / conceded';
      summary = `${winnerName} won (${margin})!`;
    } else if (inn2 && inn2.legalDeliveries > 0) {
      if (inn2.totalRuns > inn1.totalRuns) {
        const battingTeam = inn2.battingTeamId === teamA.id ? teamA : teamB;
        const wicketsRem = Math.max(0, activeMatch.settings.wicketsPerInnings - inn2.totalWickets);
        winnerId = battingTeam.id;
        winnerName = battingTeam.name;
        margin = `${wicketsRem} wicket${wicketsRem === 1 ? '' : 's'}`;
        summary = `${winnerName} won by ${margin}!`;
      } else if (inn2.totalRuns < inn1.totalRuns) {
        const bowlingTeam = inn2.battingTeamId === teamA.id ? teamB : teamA;
        const runDiff = inn1.totalRuns - inn2.totalRuns;
        winnerId = bowlingTeam.id;
        winnerName = bowlingTeam.name;
        margin = `${runDiff} run${runDiff === 1 ? '' : 's'}`;
        summary = `${winnerName} won by ${margin}!`;
      } else {
        margin = 'Match Tied';
        summary = `Match Tied at ${inn1.totalRuns} runs!`;
      }
    } else {
      const battingTeam = inn1.battingTeamId === teamA.id ? teamA : teamB;
      winnerId = battingTeam.id;
      winnerName = battingTeam.name;
      margin = customReason || 'Declared winner on match position';
      summary = `${winnerName} declared winner based on current game score!`;
    }

    const completedMatch: Match = {
      ...activeMatch,
      status: 'completed',
      innings1: { ...inn1, isCompleted: true },
      innings2: inn2 ? { ...inn2, isCompleted: true } : undefined,
      result: {
        isCompleted: true,
        winnerTeamId: winnerId,
        winnerTeamName: winnerName,
        margin,
        summary
      },
      updatedAt: new Date().toISOString()
    };

    setActiveMatchState(completedMatch);
    await MatchService.saveMatch(completedMatch);
    setAllMatches((prev) => prev.map((m) => (m.id === completedMatch.id ? completedMatch : m)));
    setCompletedMatchAnnouncement(completedMatch);
    confetti({ particleCount: 140, spread: 100, origin: { y: 0.6 } });
    soundService.playMilestoneCelebration();
  };

  // Start 2nd innings
  const startSecondInnings = async (
    strikerId: string,
    nonStrikerId: string,
    bowlerId: string
  ) => {
    if (!activeMatch) return;
    const updated = CricketScoringEngine.startSecondInnings(
      activeMatch,
      strikerId,
      nonStrikerId,
      bowlerId
    );
    setActiveMatchState(updated);
    await MatchService.saveMatch(updated);
    setAllMatches((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
  };

  // Apply DLS Rain Interruption Target
  const applyDLSTarget = async (
    revisedOvers: number,
    wicketsLost: number,
    oversBowled: number
  ) => {
    if (!activeMatch) return;
    const updated = DLSCalculator.applyRainInterruptionToMatch(
      activeMatch,
      revisedOvers,
      wicketsLost,
      oversBowled
    );
    setActiveMatchState(updated);
    await MatchService.saveMatch(updated);
    setAllMatches((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
  };

  const deleteMatch = async (matchId: string) => {
    await MatchService.deleteMatch(matchId);
    setAllMatches((prev) => prev.filter((m) => m.id !== matchId));
    if (activeMatch?.id === matchId) {
      const remaining = allMatches.filter((m) => m.id !== matchId);
      setActiveMatchState(remaining.length > 0 ? remaining[0] : null);
    }
  };

  const updateMatch = async (matchId: string, updates: Partial<Match>): Promise<Match | null> => {
    const updated = await MatchService.updateMatch(matchId, updates);
    if (updated) {
      setAllMatches((prev) => prev.map((m) => (m.id === matchId ? updated : m)));
      if (activeMatch?.id === matchId) {
        setActiveMatchState(updated);
      }
    }
    return updated;
  };

  const updatePlayer = async (player: Player) => {
    await PlayerService.updatePlayer(player);
  };

  const updatePlayerStats = async (
    playerId: string,
    customStats: Partial<PlayerCareerStats>
  ) => {
    await PlayerService.updatePlayerStats(playerId, customStats);
  };

  const deletePlayer = async (playerId: string) => {
    await PlayerService.deletePlayer(playerId);
  };

  const dismissMilestone = () => {
    setActiveMilestone(null);
  };

  const toggleAudio = () => {
    const next = soundService.toggleMute();
    setIsAudioMuted(next);
  };

  const switchUserRole = (role: 'admin' | 'creator' | 'scorer' | 'spectator') => {
    const updated = AuthService.switchRole(role);
    setCurrentUser(updated);
  };

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    if (next === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  const isAdmin = currentUser.role === 'admin';

  return (
    <CricketContext.Provider
      value={{
        activeMatch,
        setActiveMatch,
        loadMatchById,
        allMatches,
        refreshMatches,
        deleteMatch,
        updateMatch,
        updatePlayer,
        updatePlayerStats,
        deletePlayer,
        recordBall,
        undoBall,
        editBall,
        deleteBall,
        swapStriker,
        changeBowler,
        endMatch,
        completedMatchAnnouncement,
        dismissWinnerAnnouncement: () => setCompletedMatchAnnouncement(null),
        startSecondInnings,
        applyDLSTarget,
        clearAllPlayersDatabase,
        clearEntireDatabase,
        deleteTeam,
        activeMilestone,
        dismissMilestone,
        currentUser,
        switchUserRole,
        isAdmin,
        isOnline,
        theme,
        toggleTheme,
        isAudioMuted,
        toggleAudio
      }}
    >
      {children}
    </CricketContext.Provider>
  );
};

export const useCricket = () => {
  const ctx = useContext(CricketContext);
  if (!ctx) {
    throw new Error('useCricket must be used within a CricketProvider');
  }
  return ctx;
};


