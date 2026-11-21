import { Match } from '../types/cricket';
import { CricketScoringEngine } from './cricketScoringEngine';

// ICC Standard Edition Resource Percentages Table (Approximation for overs 0 to 50 & wickets 0 to 9)
// Matrix: rows = overs remaining (0 to 50), cols = wickets lost (0 to 9)
export class DLSCalculator {
  private static getResourcePercentage(oversRemaining: number, wicketsLost: number): number {
    const w = Math.min(9, Math.max(0, wicketsLost));
    const u = Math.min(50, Math.max(0, oversRemaining));

    if (u === 0) return 0;

    // ICC standard exponential resource model: R(u, w) = R0(w) * (1 - exp(-b(w) * u))
    const r0 = [100.0, 93.4, 85.1, 74.9, 62.7, 49.0, 34.9, 22.0, 11.9, 4.7];
    const b = [0.035, 0.034, 0.032, 0.030, 0.027, 0.024, 0.020, 0.016, 0.012, 0.008];

    const maxRes = r0[w];
    const decay = b[w];
    const resource = maxRes * (1 - Math.exp(-decay * u));

    return Math.min(100, Math.max(0, Number(resource.toFixed(2))));
  }

  /**
   * Calculates revised DLS target for Team 2 after rain interruption
   */
  public static calculateRevisedTarget(
    team1Runs: number,
    team1TotalOvers: number,
    team2RevisedOvers: number,
    wicketsLostAtInterruption: number = 0,
    oversBowledBeforeInterruption: number = 0
  ): {
    revisedTarget: number;
    team1Resource: number;
    team2Resource: number;
    explanation: string;
  } {
    // Team 1 resources (usually 100% if they had full allocation, or resource of their allocated overs)
    const team1Resource = this.getResourcePercentage(team1TotalOvers, 0);

    // Team 2 resources:
    // If interruption occurs before Innings 2 starts:
    // Team 2 gets resource for team2RevisedOvers with 0 wickets lost
    let team2Resource: number;
    if (oversBowledBeforeInterruption === 0) {
      team2Resource = this.getResourcePercentage(team2RevisedOvers, 0);
    } else {
      // Interruption during innings 2
      const resStart = this.getResourcePercentage(team1TotalOvers, 0);
      const oversLost = Math.max(0, team1TotalOvers - team2RevisedOvers);
      const resLost = this.getResourcePercentage(oversLost, wicketsLostAtInterruption);
      team2Resource = Math.max(0, resStart - resLost);
    }

    let revisedTarget: number;
    const g50 = 245; // Standard ODI/T20 benchmark par factor

    if (team2Resource <= team1Resource) {
      // Team 2 has fewer resources
      const parScore = Math.floor(team1Runs * (team2Resource / team1Resource));
      revisedTarget = parScore + 1;
    } else {
      // Team 2 has more resources (e.g. if Team 1 innings was cut short)
      const parScore = team1Runs + Math.floor(((team2Resource - team1Resource) / 100) * g50);
      revisedTarget = parScore + 1;
    }

    const explanation = `DLS Revised Target: ${revisedTarget} runs from ${team2RevisedOvers} overs (R1: ${team1Resource}%, R2: ${team2Resource}%).`;

    return {
      revisedTarget: Math.max(1, revisedTarget),
      team1Resource,
      team2Resource,
      explanation
    };
  }

  /**
   * Applies DLS rain interruption to an active match and recalculates state
   */
  public static applyRainInterruptionToMatch(
    match: Match,
    revisedOvers: number,
    wicketsAtInterruption: number = 0,
    oversBowledBeforeInterruption: number = 0
  ): Match {
    const team1Runs = match.innings1.totalRuns;
    const team1Overs = match.settings.totalOvers;

    const { revisedTarget, explanation } = this.calculateRevisedTarget(
      team1Runs,
      team1Overs,
      revisedOvers,
      wicketsAtInterruption,
      oversBowledBeforeInterruption
    );

    // Update match settings
    const updatedMatch: Match = {
      ...match,
      settings: {
        ...match.settings,
        totalOvers: revisedOvers
      }
    };

    // Rebuild match state
    const rebuilt = CricketScoringEngine.rebuildMatchState(updatedMatch);

    // If innings 2 exists, update summary with DLS
    if (rebuilt.innings2) {
      if (rebuilt.innings2.totalRuns >= revisedTarget) {
        const remainingWkts = Math.max(0, match.settings.wicketsPerInnings - rebuilt.innings2.totalWickets);
        rebuilt.result = {
          isCompleted: true,
          winnerTeamId: rebuilt.innings2.battingTeamId,
          winnerTeamName:
            rebuilt.innings2.battingTeamId === match.teamA.id ? match.teamA.name : match.teamB.name,
          margin: `${remainingWkts} wickets (DLS Method)`,
          summary: `${
            rebuilt.innings2.battingTeamId === match.teamA.id ? match.teamA.name : match.teamB.name
          } won by ${remainingWkts} wickets (DLS Method)!`
        };
        rebuilt.status = 'completed';
      } else if (rebuilt.innings2.isCompleted) {
        if (rebuilt.innings2.totalRuns === revisedTarget - 1) {
          rebuilt.result = {
            isCompleted: true,
            margin: 'Match Tied (DLS Method)',
            summary: `Match Tied on DLS Method!`
          };
          rebuilt.status = 'completed';
        } else {
          const runDiff = revisedTarget - 1 - rebuilt.innings2.totalRuns;
          const bowlingTeam =
            rebuilt.innings2.bowlingTeamId === match.teamA.id ? match.teamA : match.teamB;
          rebuilt.result = {
            isCompleted: true,
            winnerTeamId: bowlingTeam.id,
            winnerTeamName: bowlingTeam.name,
            margin: `${runDiff} runs (DLS Method)`,
            summary: `${bowlingTeam.name} won by ${runDiff} runs (DLS Method)!`
          };
          rebuilt.status = 'completed';
        }
      } else {
        const bowlingTeamName =
          rebuilt.innings2.battingTeamId === match.teamA.id ? match.teamB.name : match.teamA.name;
        rebuilt.result = {
          isCompleted: false,
          summary: `Target revised to ${revisedTarget} runs off ${revisedOvers} overs (DLS Method).`
        };
      }
    }

    return rebuilt;
  }
}

