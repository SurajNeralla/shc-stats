import React, { useState, useMemo, useEffect } from 'react';
import { GullyStoreProvider, useGullyStore } from './store/useGullyStore';
import { ScoringView } from './components/ScoringView';
import { ScorecardView } from './components/ScorecardView';
import { NewMatchModal } from './components/NewMatchModal';
import { MatchFormat } from './types';
import { Trash2 } from 'lucide-react';

type Tab = 'home' | 'cups' | 'teams' | 'stats' | 'history';

function GullyScorerApp() {
  const {
    isAdmin,
    loginAdmin,
    logoutAdmin,
    matches,
    teams,
    tournaments,
    activeMatch,
    setActiveMatchId,
    createTeam,
    addPlayerToTeam,
    deleteTeam,
    deleteMatch,
    createTournament
  } = useGullyStore();

  const [tab, setTab] = useState<Tab>('home');
  const [viewMode, setViewMode] = useState<'tabs' | 'scoring' | 'watch' | 'scorecard'>('tabs');
  const [scorecardReturnMode, setScorecardReturnMode] = useState<'scoring' | 'watch'>('scoring');
  const [showNewMatch, setShowNewMatch] = useState(false);
  const [showSignIn, setShowSignIn] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [showInstallBanner, setShowInstallBanner] = useState(true);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  // Cups tab state
  const [cupsKind, setCupsKind] = useState<'Tournaments' | 'Series'>('Tournaments');
  const [showCreateTour, setShowCreateTour] = useState(false);
  const [tourName, setTourName] = useState('');
  const [tourSelectedTeams, setTourSelectedTeams] = useState<string[]>([]);

  // Teams tab state
  const [newTeamName, setNewTeamName] = useState('');
  const [newPlayerInputs, setNewPlayerInputs] = useState<Record<string, string>>({});

  // Stats tab state
  const [statsFormat, setStatsFormat] = useState<MatchFormat>('Limited overs');
  const [statsCat, setStatsCat] = useState<'Runs' | 'Wkts' | 'SR' | '6s' | 'Field'>('Runs');

  // History tab state
  const [historySearch, setHistorySearch] = useState('');
  const [historyFilter, setHistoryFilter] = useState<'All' | 'Live' | 'Completed'>('All');

  useEffect(() => {
    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      setShowInstallBanner(false);
    } else {
      alert('To install: tap your browser menu and select "Add to Home Screen" or "Install app".');
    }
  };

  // Summary stats for Home hero
  const homeStats = useMemo(() => {
    let runs = 0;
    let highestScore = 0;
    let wickets = 0;
    matches.forEach((m) => {
      [m.innings1, m.innings2].forEach((inn) => {
        if (!inn) return;
        runs += inn.totalRuns;
        wickets += inn.wickets;
        const batterRunsInInn: Record<string, number> = {};
        inn.balls.forEach((b) => {
          if (b.extraType === 'none' || b.extraType === 'noBall') {
            batterRunsInInn[b.strikerId] = (batterRunsInInn[b.strikerId] || 0) + b.runs;
          }
        });
        Object.values(batterRunsInInn).forEach((r) => {
          if (r > highestScore) highestScore = r;
        });
      });
    });
    return {
      matchesCount: matches.length,
      runs,
      highestScore,
      wickets
    };
  }, [matches]);

  // Leaderboard calculation for Stats tab (grouped by player name so Joker stats combine cleanly)
  const leaderboard = useMemo(() => {
    interface PlayerAgg {
      id: string;
      name: string;
      matchIds: Set<string>;
      runs: number;
      balls: number;
      sixes: number;
      highestScore: number;
      thirties: number;
      fifties: number;
      wickets: number;
      legalBallsBowled: number;
      runsConceded: number;
      bestWickets: number;
      bestRuns: number;
      field: number;
    }

    const map: Record<string, PlayerAgg> = {};

    matches
      .filter((m) => m.format === statsFormat)
      .forEach((m) => {
        const allPlayers = [...m.teamA.players, ...m.teamB.players];
        const getName = (id: string) => allPlayers.find((p) => p.id === id)?.name || 'Player';
        const ensure = (id: string) => {
          const displayName = getName(id);
          const key = displayName.trim().toLowerCase();
          if (!map[key]) {
            map[key] = {
              id: key,
              name: displayName,
              matchIds: new Set<string>(),
              runs: 0,
              balls: 0,
              sixes: 0,
              highestScore: 0,
              thirties: 0,
              fifties: 0,
              wickets: 0,
              legalBallsBowled: 0,
              runsConceded: 0,
              bestWickets: 0,
              bestRuns: 999,
              field: 0
            };
          }
          map[key].matchIds.add(m.id);
          return map[key];
        };

        [m.innings1, m.innings2].forEach((inn) => {
          if (!inn) return;

          const innBatRuns: Record<string, number> = {};
          const innBowlSpell: Record<string, { wickets: number; runs: number }> = {};

          inn.balls.forEach((b) => {
            const bat = ensure(b.strikerId);
            const batterScored = b.extraType === 'none' || b.extraType === 'noBall' ? b.runs : 0;
            bat.runs += batterScored;
            if (b.isLegal) bat.balls += 1;
            if (batterScored === 6) bat.sixes += 1;

            innBatRuns[bat.id] = (innBatRuns[bat.id] || 0) + batterScored;

            const bowl = ensure(b.bowlerId);
            const ballRunsConceded =
              b.extraType === 'bye' || b.extraType === 'legBye' ? 0 : b.runs + b.extraRuns;
            bowl.runsConceded += ballRunsConceded;
            if (b.isLegal) bowl.legalBallsBowled += 1;

            if (!innBowlSpell[bowl.id]) {
              innBowlSpell[bowl.id] = { wickets: 0, runs: 0 };
            }
            innBowlSpell[bowl.id].runs += ballRunsConceded;

            if (b.isWicket && b.dismissalType !== 'run_out') {
              bowl.wickets += 1;
              innBowlSpell[bowl.id].wickets += 1;
            }
            if (b.isWicket && b.fielderId) {
              ensure(b.fielderId).field += 1;
            }
          });

          // Update Highest Score, 30s, 50s per innings
          Object.entries(innBatRuns).forEach(([key, r]) => {
            const p = map[key];
            if (!p) return;
            if (r > p.highestScore) p.highestScore = r;
            if (r >= 50) p.fifties += 1;
            else if (r >= 30) p.thirties += 1;
          });

          // Update Best Bowling Figures per innings
          Object.entries(innBowlSpell).forEach(([key, spell]) => {
            const p = map[key];
            if (!p) return;
            if (
              spell.wickets > p.bestWickets ||
              (spell.wickets === p.bestWickets && spell.runs < p.bestRuns)
            ) {
              p.bestWickets = spell.wickets;
              p.bestRuns = spell.runs;
            }
          });
        });
      });

    const list = Object.values(map).map((p) => ({
      ...p,
      matchesCount: p.matchIds.size,
      strikeRate: p.balls > 0 ? (p.runs / p.balls) * 100 : 0,
      overs: `${Math.floor(p.legalBallsBowled / 6)}.${p.legalBallsBowled % 6}`,
      economy: p.legalBallsBowled > 0 ? (p.runsConceded / p.legalBallsBowled) * 6 : 0,
      bestBowlingFigures: p.legalBallsBowled > 0 ? `${p.bestWickets}/${p.bestRuns}` : '0/0'
    }));

    if (statsCat === 'Runs') {
      return list.filter((p) => p.runs > 0 || p.balls > 0).sort((a, b) => b.runs - a.runs);
    }
    if (statsCat === 'Wkts') {
      return list
        .filter((p) => p.legalBallsBowled > 0)
        .sort((a, b) => b.wickets - a.wickets || a.economy - b.economy);
    }
    if (statsCat === '6s') return list.filter((p) => p.sixes > 0).sort((a, b) => b.sixes - a.sixes);
    if (statsCat === 'Field') return list.filter((p) => p.field > 0).sort((a, b) => b.field - a.field);
    return list
      .filter((p) => p.balls >= 3)
      .sort((a, b) => b.strikeRate - a.strikeRate);
  }, [matches, statsFormat, statsCat]);

  // Filtered History
  const filteredHistory = useMemo(() => {
    return matches.filter((m) => {
      if (historyFilter === 'Live' && m.status !== 'live') return false;
      if (historyFilter === 'Completed' && m.status !== 'completed') return false;
      if (historySearch.trim()) {
        const q = historySearch.toLowerCase();
        return (
          m.teamA.name.toLowerCase().includes(q) || m.teamB.name.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [matches, historyFilter, historySearch]);

  const liveMatches = matches.filter((m) => m.status === 'live');

  return (
    <div className="min-h-screen bg-[#050507] text-white flex flex-col items-center">
      <div className="w-full max-w-md min-h-screen flex flex-col px-4 pt-4 pb-24">
        {viewMode === 'scoring' && activeMatch ? (
          <ScoringView
            onBack={() => setViewMode('tabs')}
            onViewScorecard={() => {
              setScorecardReturnMode('scoring');
              setViewMode('scorecard');
            }}
          />
        ) : viewMode === 'watch' && activeMatch ? (
          <ScoringView
            onBack={() => setViewMode('tabs')}
            onViewScorecard={() => {
              setScorecardReturnMode('watch');
              setViewMode('scorecard');
            }}
            readOnly
          />
        ) : viewMode === 'scorecard' && activeMatch ? (
          <ScorecardView
            match={activeMatch}
            onBack={() => setViewMode(scorecardReturnMode)}
          />
        ) : (
          <>
            {/* HOME TAB */}
            {tab === 'home' && (
              <div className="space-y-5">
                {/* Top Banner */}
                <header className="flex items-center justify-between">
                  <span className="text-xs font-bold tracking-[0.18em] text-zinc-300 uppercase">
                    GULLY SCORER
                  </span>
                  {isAdmin ? (
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-[11px] font-semibold text-emerald-400">
                        Admin
                      </span>
                      <button
                        onClick={() => {
                          logoutAdmin();
                          if (viewMode === 'scoring') setViewMode('watch');
                        }}
                        className="px-3 py-1.5 rounded-full bg-[#141419] border border-zinc-800 text-xs font-medium text-zinc-300 hover:bg-zinc-800 transition-colors"
                      >
                        Sign out
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => {
                        setLoginError('');
                        setShowSignIn(true);
                      }}
                      className="px-3.5 py-1.5 rounded-full bg-[#141419] border border-zinc-800 text-xs font-medium text-zinc-200 hover:bg-zinc-800 transition-colors"
                    >
                      Sign in
                    </button>
                  )}
                </header>

                {/* Hero */}
                <section className="space-y-2 pt-1">
                  <h1 className="text-2xl font-bold tracking-tight text-white leading-snug">
                    Score every ball. No login needed.
                  </h1>
                  <p className="text-sm text-zinc-400">
                    Tap or just say it: &quot;four&quot;, &quot;wide&quot;, &quot;out&quot;.
                  </p>

                  {/* 4-stat summary row */}
                  <div className="grid grid-cols-4 gap-2 pt-3">
                    {[
                      { label: 'Matches', value: homeStats.matchesCount },
                      { label: 'Runs', value: homeStats.runs },
                      { label: 'High Score', value: homeStats.highestScore },
                      { label: 'Wickets', value: homeStats.wickets }
                    ].map((s) => (
                      <div
                        key={s.label}
                        className="p-2.5 rounded-xl bg-[#111116] border border-zinc-800/80 text-center"
                      >
                        <div className="text-lg font-bold text-white">{s.value}</div>
                        <div className="text-[11px] text-zinc-400">{s.label}</div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Primary Actions */}
                <main className="space-y-3">
                  {isAdmin && (
                    <button
                      onClick={() => setShowNewMatch(true)}
                      className="w-full py-3.5 px-4 rounded-2xl bg-white text-black font-semibold text-sm hover:bg-zinc-200 transition-colors"
                    >
                      + Start new match
                    </button>
                  )}

                  <button
                    onClick={() => {
                      if (liveMatches.length > 0) {
                        setActiveMatchId(liveMatches[0].id);
                        setViewMode('watch');
                      } else {
                        alert('No live matches right now. Start a new match first!');
                      }
                    }}
                    className="w-full py-3.5 px-4 rounded-2xl bg-[#111116] border border-zinc-800 text-white font-medium text-sm hover:bg-zinc-900 transition-colors flex items-center justify-center gap-2"
                  >
                    <span>📡</span>
                    <span>Watch a live match</span>
                  </button>

                  {/* PWA Install Banner */}
                  {showInstallBanner && (
                    <div className="p-4 rounded-2xl bg-[#111116] border border-zinc-800/90 space-y-2.5 relative">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h2 className="text-sm font-semibold text-white">Install it like an app</h2>
                          <p className="text-xs text-zinc-400 mt-0.5">
                            Opens full screen from your home screen and works offline.
                          </p>
                        </div>
                        <button
                          onClick={() => setShowInstallBanner(false)}
                          className="text-[11px] text-zinc-500 hover:text-zinc-300 shrink-0"
                        >
                          Dismiss
                        </button>
                      </div>
                      <button
                        onClick={handleInstallClick}
                        className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-semibold transition-colors"
                      >
                        Install app
                      </button>
                    </div>
                  )}

                  {/* Matches List or Empty State */}
                  {matches.length === 0 ? (
                    <div className="py-10 px-4 rounded-2xl bg-[#0b0b0f] border border-zinc-900 text-center space-y-2">
                      <div className="text-3xl">🏏</div>
                      <h3 className="text-sm font-semibold text-white">No matches yet</h3>
                      <p className="text-xs text-zinc-400">
                        Set one up in under 30 seconds. Everything stays on this phone.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5 pt-1">
                      <h3 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                        Recent Matches
                      </h3>
                      {matches.slice(0, 5).map((m) => (
                        <button
                          key={m.id}
                          onClick={() => {
                            setActiveMatchId(m.id);
                            setViewMode(isAdmin ? 'scoring' : 'watch');
                          }}
                          className="w-full text-left p-3.5 rounded-2xl bg-[#111116] border border-zinc-800/80 hover:border-zinc-700 transition-colors space-y-1.5"
                        >
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-zinc-400">{m.format}</span>
                            <div className="flex items-center gap-2">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                  m.status === 'live'
                                    ? 'bg-emerald-500/15 text-emerald-400'
                                    : 'bg-zinc-800 text-zinc-400'
                                }`}
                              >
                                {m.status === 'live' ? 'LIVE' : 'COMPLETED'}
                              </span>
                              {isAdmin && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (confirm(`Delete ${m.teamA.name} vs ${m.teamB.name}?`)) {
                                      deleteMatch(m.id);
                                    }
                                  }}
                                  className="p-1 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                                  title="Delete match"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center justify-between text-sm font-semibold text-white">
                            <span>{m.teamA.name}</span>
                            <span>
                              {m.innings1.battingTeamId === m.teamA.id
                                ? `${m.innings1.totalRuns}/${m.innings1.wickets}`
                                : m.innings2
                                ? `${m.innings2.totalRuns}/${m.innings2.wickets}`
                                : '-'}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-sm font-semibold text-white">
                            <span>{m.teamB.name}</span>
                            <span>
                              {m.innings1.battingTeamId === m.teamB.id
                                ? `${m.innings1.totalRuns}/${m.innings1.wickets}`
                                : m.innings2
                                ? `${m.innings2.totalRuns}/${m.innings2.wickets}`
                                : '-'}
                            </span>
                          </div>
                          {m.resultText && (
                            <p className="text-xs text-emerald-400 pt-1">{m.resultText}</p>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </main>
              </div>
            )}

            {/* CUPS TAB */}
            {tab === 'cups' && (
              <div className="space-y-5">
                <h1 className="text-2xl font-bold text-white">Tournaments</h1>

                <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#111116] border border-zinc-800">
                  {(['Tournaments', 'Series'] as const).map((k) => (
                    <button
                      key={k}
                      onClick={() => setCupsKind(k)}
                      className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
                        cupsKind === k ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {k}
                    </button>
                  ))}
                </div>

                {isAdmin && (
                  <button
                    onClick={() => setShowCreateTour(true)}
                    className="w-full py-3 rounded-2xl bg-white text-black font-semibold text-sm hover:bg-zinc-200 transition-colors"
                  >
                    + Create tournament
                  </button>
                )}

                {tournaments.filter((t) => t.kind === cupsKind).length === 0 ? (
                  <div className="py-12 px-4 rounded-2xl bg-[#0b0b0f] border border-zinc-900 text-center space-y-2">
                    <div className="text-3xl">🏆</div>
                    <h3 className="text-sm font-semibold text-white">No tournaments yet</h3>
                    <p className="text-xs text-zinc-400">
                      Pick your teams, and fixtures plus a points table with net run rate are made for you.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {tournaments
                      .filter((t) => t.kind === cupsKind)
                      .map((t) => (
                        <div
                          key={t.id}
                          className="p-4 rounded-2xl bg-[#111116] border border-zinc-800 space-y-2"
                        >
                          <div className="flex items-center justify-between">
                            <h3 className="font-bold text-white text-sm">{t.name}</h3>
                            <span className="text-[11px] text-zinc-400">
                              {t.teamIds.length} teams • {t.fixtures.length} fixtures
                            </span>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            )}

            {/* TEAMS TAB */}
            {tab === 'teams' && (
              <div className="space-y-5">
                <h1 className="text-2xl font-bold text-white">My Teams</h1>

                {isAdmin && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!newTeamName.trim()) return;
                      createTeam(newTeamName);
                      setNewTeamName('');
                    }}
                    className="flex gap-2"
                  >
                    <input
                      type="text"
                      placeholder="New team name"
                      value={newTeamName}
                      onChange={(e) => setNewTeamName(e.target.value)}
                      className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#111116] border border-zinc-800 text-sm text-white placeholder-zinc-500 outline-none"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2.5 rounded-xl bg-white text-black font-semibold text-sm hover:bg-zinc-200 transition-colors"
                    >
                      Create
                    </button>
                  </form>
                )}

                <p className="text-xs text-zinc-400">
                  Teams you play with are saved here automatically, with their squads.
                </p>

                <div className="space-y-3">
                  {teams.map((t) => (
                    <div
                      key={t.id}
                      className="p-4 rounded-2xl bg-[#111116] border border-zinc-800 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <h3 className="font-bold text-white text-sm">{t.name}</h3>
                        {isAdmin && (
                          <button
                            onClick={() => deleteTeam(t.id)}
                            className="text-xs text-rose-400 hover:underline"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {t.players.map((p) => (
                          <span
                            key={p.id}
                            className="px-2.5 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-xs text-zinc-300"
                          >
                            {p.name}
                          </span>
                        ))}
                      </div>
                      {isAdmin && (
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="Add player"
                            value={newPlayerInputs[t.id] || ''}
                            onChange={(e) =>
                              setNewPlayerInputs((prev) => ({ ...prev, [t.id]: e.target.value }))
                            }
                            className="flex-1 px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-white outline-none"
                          />
                          <button
                            onClick={() => {
                              const val = newPlayerInputs[t.id] || '';
                              if (!val.trim()) return;
                              addPlayerToTeam(t.id, val);
                              setNewPlayerInputs((prev) => ({ ...prev, [t.id]: '' }));
                            }}
                            className="px-3 py-1.5 rounded-lg bg-zinc-800 text-white text-xs font-semibold"
                          >
                            Add
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* STATS TAB */}
            {tab === 'stats' && (
              <div className="space-y-5">
                <h1 className="text-2xl font-bold text-white">Leaderboard</h1>

                <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#111116] border border-zinc-800">
                  {(['Limited overs', 'Test'] as MatchFormat[]).map((f) => (
                    <button
                      key={f}
                      onClick={() => setStatsFormat(f)}
                      className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
                        statsFormat === f ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-5 gap-1.5">
                  {(['Runs', 'Wkts', 'SR', '6s', 'Field'] as const).map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setStatsCat(cat)}
                      className={`py-2 rounded-xl text-xs font-semibold transition-colors ${
                        statsCat === cat
                          ? 'bg-emerald-500 text-black'
                          : 'bg-[#111116] border border-zinc-800 text-zinc-400 hover:text-white'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {leaderboard.length === 0 ? (
                  <div className="py-12 px-4 rounded-2xl bg-[#0b0b0f] border border-zinc-900 text-center">
                    <p className="text-xs text-zinc-400">
                      Name your players when setting up a match and they show up here.
                    </p>
                  </div>
                ) : statsCat === 'Wkts' ? (
                  <div className="rounded-2xl bg-[#111116] border border-zinc-800 overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-zinc-800 text-[10px] uppercase text-zinc-500">
                          <th className="py-2.5 px-3">Bowler</th>
                          <th className="py-2.5 px-2 text-right">M</th>
                          <th className="py-2.5 px-2 text-right">O</th>
                          <th className="py-2.5 px-2 text-right text-emerald-400">W</th>
                          <th className="py-2.5 px-2 text-right">ECON</th>
                          <th className="py-2.5 px-3 text-right">BBI</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800/60">
                        {leaderboard.map((b, idx) => (
                          <tr key={b.id}>
                            <td className="py-3 px-3 font-semibold text-white">
                              <span className="text-zinc-500 mr-1.5">{idx + 1}.</span>
                              {b.name}
                            </td>
                            <td className="py-3 px-2 text-right text-zinc-400">{b.matchesCount}</td>
                            <td className="py-3 px-2 text-right text-zinc-300">{b.overs}</td>
                            <td className="py-3 px-2 text-right font-bold text-emerald-400">{b.wickets}</td>
                            <td className="py-3 px-2 text-right text-zinc-300">{b.economy.toFixed(2)}</td>
                            <td className="py-3 px-3 text-right font-semibold text-white">
                              {b.bestBowlingFigures}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : statsCat === 'Field' ? (
                  <div className="space-y-2">
                    {leaderboard.map((p, idx) => (
                      <div
                        key={p.id}
                        className="p-3.5 rounded-2xl bg-[#111116] border border-zinc-800 flex items-center justify-between"
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-bold text-zinc-500 w-5">{idx + 1}</span>
                          <div>
                            <span className="text-sm font-semibold text-white block">{p.name}</span>
                            <span className="text-[11px] text-zinc-500">{p.matchesCount} matches</span>
                          </div>
                        </div>
                        <span className="text-sm font-bold text-emerald-400">
                          {p.field} dismissals
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-2xl bg-[#111116] border border-zinc-800 overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-zinc-800 text-[10px] uppercase text-zinc-500">
                          <th className="py-2.5 px-3">Batter</th>
                          <th className="py-2.5 px-1.5 text-right">M</th>
                          <th className="py-2.5 px-1.5 text-right text-emerald-400">R</th>
                          <th className="py-2.5 px-1.5 text-right">B</th>
                          <th className="py-2.5 px-1.5 text-right">SR</th>
                          <th className="py-2.5 px-1.5 text-right">HS</th>
                          <th className="py-2.5 px-1.5 text-right">30s</th>
                          <th className="py-2.5 px-3 text-right">50s</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800/60">
                        {leaderboard.map((p, idx) => (
                          <tr key={p.id}>
                            <td className="py-3 px-3 font-semibold text-white">
                              <span className="text-zinc-500 mr-1.5">{idx + 1}.</span>
                              {p.name}
                            </td>
                            <td className="py-3 px-1.5 text-right text-zinc-400">{p.matchesCount}</td>
                            <td className="py-3 px-1.5 text-right font-bold text-emerald-400">{p.runs}</td>
                            <td className="py-3 px-1.5 text-right text-zinc-300">{p.balls}</td>
                            <td className="py-3 px-1.5 text-right text-zinc-300">
                              {p.strikeRate.toFixed(1)}
                            </td>
                            <td className="py-3 px-1.5 text-right font-semibold text-white">
                              {p.highestScore}
                            </td>
                            <td className="py-3 px-1.5 text-right text-zinc-300">{p.thirties}</td>
                            <td className="py-3 px-3 text-right text-zinc-300">{p.fifties}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* HISTORY TAB */}
            {tab === 'history' && (
              <div className="space-y-5">
                <h1 className="text-2xl font-bold text-white">Match History</h1>

                <input
                  type="text"
                  placeholder="Search a team"
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#111116] border border-zinc-800 text-sm text-white placeholder-zinc-500 outline-none"
                />

                <div className="grid grid-cols-3 gap-2 p-1 rounded-xl bg-[#111116] border border-zinc-800">
                  {(['All', 'Live', 'Completed'] as const).map((f) => (
                    <button
                      key={f}
                      onClick={() => setHistoryFilter(f)}
                      className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
                        historyFilter === f ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>

                {filteredHistory.length === 0 ? (
                  <div className="py-12 px-4 rounded-2xl bg-[#0b0b0f] border border-zinc-900 text-center">
                    <p className="text-xs text-zinc-400">No matches here yet.</p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {filteredHistory.map((m) => (
                      <button
                        key={m.id}
                        onClick={() => {
                          setActiveMatchId(m.id);
                          setViewMode(isAdmin ? 'scoring' : 'watch');
                        }}
                        className="w-full text-left p-3.5 rounded-2xl bg-[#111116] border border-zinc-800 space-y-1"
                      >
                        <div className="flex items-center justify-between text-xs text-zinc-400">
                          <span>{m.format}</span>
                          <div className="flex items-center gap-2">
                            <span>{m.status.toUpperCase()}</span>
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (confirm(`Delete ${m.teamA.name} vs ${m.teamB.name}?`)) {
                                    deleteMatch(m.id);
                                  }
                                }}
                                className="p-1 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                                title="Delete match"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                        <div className="text-sm font-semibold text-white">
                          {m.teamA.name} vs {m.teamB.name}
                        </div>
                        {m.resultText && (
                          <div className="text-xs text-emerald-400">{m.resultText}</div>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Persistent Bottom Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-[#050507]/95 backdrop-blur-md border-t border-zinc-900 flex justify-center">
        <div className="w-full max-w-md grid grid-cols-5 py-2">
          {[
            { id: 'home', icon: '⌂', label: 'Home' },
            { id: 'cups', icon: '🏆', label: 'Cups' },
            { id: 'teams', icon: '👥', label: 'Teams' },
            { id: 'stats', icon: '★', label: 'Stats' },
            { id: 'history', icon: '☰', label: 'History' }
          ].map((item) => {
            const active = viewMode === 'tabs' && tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setTab(item.id as Tab);
                  setViewMode('tabs');
                }}
                className={`flex flex-col items-center justify-center gap-0.5 py-1 transition-colors ${
                  active ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                <span className="text-base leading-none">{item.icon}</span>
                <span className="text-[11px] font-medium">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* New Match Modal */}
      <NewMatchModal
        isOpen={showNewMatch}
        onClose={() => setShowNewMatch(false)}
        onStarted={() => {
          setShowNewMatch(false);
          setViewMode('scoring');
        }}
      />

      {/* Admin Sign In Modal */}
      {showSignIn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const ok = loginAdmin(loginEmail, loginPassword);
              if (ok) {
                setShowSignIn(false);
                setLoginEmail('');
                setLoginPassword('');
                setLoginError('');
              } else {
                setLoginError('Invalid admin email or password.');
              }
            }}
            className="w-full max-w-sm rounded-2xl bg-[#111116] border border-zinc-800 p-5 space-y-4"
          >
            <div>
              <h3 className="text-base font-bold text-white">Admin Sign in</h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Spectators can view matches and stats freely. Only Admin can create, edit, or delete.
              </p>
            </div>

            {loginError && (
              <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-medium">
                {loginError}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs text-zinc-400 block">Email</label>
              <input
                type="email"
                placeholder="admin@shc.com"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white outline-none"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-zinc-400 block">Password</label>
              <input
                type="password"
                placeholder="••••••••"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white outline-none"
                required
              />
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowSignIn(false)}
                className="flex-1 py-2.5 rounded-xl bg-zinc-900 text-zinc-400 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-white text-black text-xs font-bold"
              >
                Sign in
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Create Tournament Modal */}
      {showCreateTour && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!tourName.trim() || tourSelectedTeams.length < 2) {
                alert('Enter a name and select at least 2 teams.');
                return;
              }
              createTournament({
                name: tourName,
                kind: cupsKind,
                format: 'Limited overs',
                overs: 6,
                teamIds: tourSelectedTeams
              });
              setTourName('');
              setTourSelectedTeams([]);
              setShowCreateTour(false);
            }}
            className="w-full max-w-sm rounded-2xl bg-[#111116] border border-zinc-800 p-5 space-y-4"
          >
            <h3 className="text-base font-bold text-white">Create {cupsKind === 'Series' ? 'Series' : 'Tournament'}</h3>
            <input
              type="text"
              placeholder="Tournament name"
              value={tourName}
              onChange={(e) => setTourName(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white outline-none"
              required
            />
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              <span className="text-xs text-zinc-400 block">Select Teams (min 2)</span>
              {teams.length === 0 ? (
                <p className="text-xs text-zinc-500">Create teams in the Teams tab first.</p>
              ) : (
                teams.map((t) => {
                  const checked = tourSelectedTeams.includes(t.id);
                  return (
                    <label
                      key={t.id}
                      className="flex items-center gap-2 p-2 rounded-lg bg-zinc-900 text-xs text-white cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setTourSelectedTeams((prev) =>
                            checked ? prev.filter((id) => id !== t.id) : [...prev, t.id]
                          )
                        }
                      />
                      <span>{t.name}</span>
                    </label>
                  );
                })
              )}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowCreateTour(false)}
                className="flex-1 py-2.5 rounded-xl bg-zinc-900 text-zinc-400 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-white text-black text-xs font-bold"
              >
                Create
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export function App() {
  return (
    <GullyStoreProvider>
      <GullyScorerApp />
    </GullyStoreProvider>
  );
}

export default App;
