import React, { useState } from 'react';
import { Match, InningsState } from '../../types/cricket';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  Cell
} from 'recharts';
import {
  TrendingUp,
  Activity,
  GitCommit,
  Users,
  BarChart3,
  Flame,
  Award
} from 'lucide-react';

interface AnalyticsViewProps {
  match: Match;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ match }) => {
  const [activeTab, setActiveTab] = useState<'manhattan' | 'worm' | 'runRate' | 'partnerships'>('manhattan');

  const inn1 = match.innings1;
  const inn2 = match.innings2;

  // Prepare Manhattan Data (Runs per over)
  const maxOvers = Math.max(
    inn1.oversSummaries.length,
    inn2?.oversSummaries.length || 0,
    1
  );

  const manhattanData = [];
  for (let i = 0; i < maxOvers; i++) {
    const o1 = inn1.oversSummaries[i];
    const o2 = inn2?.oversSummaries[i];

    manhattanData.push({
      over: `Over ${i + 1}`,
      inn1Runs: o1 ? o1.runs : 0,
      inn1Wickets: o1 ? o1.wickets : 0,
      inn2Runs: o2 ? o2.runs : 0,
      inn2Wickets: o2 ? o2.wickets : 0
    });
  }

  // Prepare Worm Graph Data (Cumulative runs progression)
  const wormData = [{ over: '0', inn1: 0, inn2: inn2 ? 0 : null }];
  const wormMax = Math.max(inn1.oversSummaries.length, inn2?.oversSummaries.length || 0);

  for (let i = 0; i < wormMax; i++) {
    const o1 = inn1.oversSummaries[i];
    const o2 = inn2?.oversSummaries[i];

    wormData.push({
      over: `${i + 1}`,
      inn1: o1 ? o1.cumulativeRuns : null as any,
      inn2: o2 ? o2.cumulativeRuns : null as any
    });
  }

  // Prepare Run Rate Data
  const runRateData = [];
  for (let i = 0; i < wormMax; i++) {
    const o1 = inn1.oversSummaries[i];
    const o2 = inn2?.oversSummaries[i];

    runRateData.push({
      over: `Ov ${i + 1}`,
      inn1RR: o1 ? o1.runRate : null,
      inn2RR: o2 ? o2.runRate : null
    });
  }

  // Combined partnerships
  const allPartnerships = [
    ...(inn1.partnerships || []),
    ...(inn1.currentPartnership ? [inn1.currentPartnership] : []),
    ...(inn2?.partnerships || []),
    ...(inn2?.currentPartnership ? [inn2.currentPartnership] : [])
  ];

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Analytics Tabs Strip */}
      <div className="flex items-center justify-between p-3 rounded-2xl bg-[#121622] border border-[#232B3B] overflow-x-auto">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {[
            { id: 'manhattan', label: 'Manhattan Chart', icon: BarChart3 },
            { id: 'worm', label: 'Worm Graph', icon: TrendingUp },
            { id: 'runRate', label: 'Run Rate Comparison', icon: Activity },
            { id: 'partnerships', label: 'Partnerships', icon: Users }
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
                  isActive
                    ? 'bg-primary text-white shadow-sm'
                    : 'bg-[#181E2E] border border-[#232B3B] text-gray-400 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 1. MANHATTAN CHART */}
      {activeTab === 'manhattan' && (
        <div className="p-5 md:p-6 rounded-3xl bg-[#121622] border border-[#232B3B] space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-primary" />
                <span>Manhattan Chart (Runs Per Over)</span>
              </h3>
              <p className="text-[11px] text-gray-400">
                Over-by-over run distribution across innings
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="flex items-center gap-1 text-primary font-semibold">
                <span className="w-2.5 h-2.5 rounded bg-primary" /> 1st Innings
              </span>
              {inn2 && (
                <span className="flex items-center gap-1 text-amber-400 font-semibold">
                  <span className="w-2.5 h-2.5 rounded bg-amber-500" /> 2nd Innings
                </span>
              )}
            </div>
          </div>

          <div className="h-72 w-full pt-4">
            {manhattanData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-gray-500 text-xs italic">
                Awaiting over completions...
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={manhattanData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#232B3B" />
                  <XAxis dataKey="over" stroke="#6B7280" fontSize={11} />
                  <YAxis stroke="#6B7280" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#121622',
                      borderColor: '#232B3B',
                      borderRadius: '12px',
                      fontSize: '12px'
                    }}
                  />
                  <Bar dataKey="inn1Runs" name="1st Innings Runs" fill="#E11D48" radius={[4, 4, 0, 0]} />
                  {inn2 && (
                    <Bar dataKey="inn2Runs" name="2nd Innings Runs" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                  )}
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      )}

      {/* 2. WORM GRAPH */}
      {activeTab === 'worm' && (
        <div className="p-5 md:p-6 rounded-3xl bg-[#121622] border border-[#232B3B] space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-primary" />
                <span>Worm Graph (Cumulative Runs Progression)</span>
              </h3>
              <p className="text-[11px] text-gray-400">
                Score comparison trajectory between both teams
              </p>
            </div>
          </div>

          <div className="h-72 w-full pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={wormData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#232B3B" />
                <XAxis dataKey="over" stroke="#6B7280" fontSize={11} label={{ value: 'Overs', position: 'insideBottom', offset: -5 }} />
                <YAxis stroke="#6B7280" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#121622',
                    borderColor: '#232B3B',
                    borderRadius: '12px',
                    fontSize: '12px'
                  }}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="inn1"
                  name={`${match.teamA.shortName} (1st Inn)`}
                  stroke="#E11D48"
                  strokeWidth={3}
                  dot={{ r: 3, fill: '#E11D48' }}
                />
                {inn2 && (
                  <Line
                    type="monotone"
                    dataKey="inn2"
                    name={`${match.teamB.shortName} (2nd Inn)`}
                    stroke="#F59E0B"
                    strokeWidth={3}
                    dot={{ r: 3, fill: '#F59E0B' }}
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* 3. RUN RATE GRAPH */}
      {activeTab === 'runRate' && (
        <div className="p-5 md:p-6 rounded-3xl bg-[#121622] border border-[#232B3B] space-y-4">
          <div>
            <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-primary" />
              <span>Run Rate Progression (CRR)</span>
            </h3>
            <p className="text-[11px] text-gray-400">
              Run rate momentum over each completed over
            </p>
          </div>

          <div className="h-72 w-full pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={runRateData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#232B3B" />
                <XAxis dataKey="over" stroke="#6B7280" fontSize={11} />
                <YAxis stroke="#6B7280" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#121622',
                    borderColor: '#232B3B',
                    borderRadius: '12px',
                    fontSize: '12px'
                  }}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="inn1RR"
                  name="1st Innings CRR"
                  stroke="#E11D48"
                  strokeWidth={2}
                />
                {inn2 && (
                  <Line
                    type="monotone"
                    dataKey="inn2RR"
                    name="2nd Innings CRR"
                    stroke="#F59E0B"
                    strokeWidth={2}
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* 4. PARTNERSHIP STATISTICS */}
      {activeTab === 'partnerships' && (
        <div className="p-5 md:p-6 rounded-3xl bg-[#121622] border border-[#232B3B] space-y-4">
          <div>
            <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-primary" />
              <span>Partnership Breakdown</span>
            </h3>
            <p className="text-[11px] text-gray-400">
              All batting partnerships formed in the match
            </p>
          </div>

          {allPartnerships.length === 0 ? (
            <p className="text-xs text-gray-500 py-6 text-center italic">
              No partnerships recorded yet.
            </p>
          ) : (
            <div className="space-y-3">
              {allPartnerships.map((p, idx) => {
                const b1Ratio = p.totalRuns > 0 ? (p.batter1Runs / p.totalRuns) * 100 : 50;

                return (
                  <div
                    key={idx}
                    className="p-3.5 rounded-2xl bg-[#181E2E] border border-[#232B3B] space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs font-bold text-white">
                      <span>
                        {p.batter1Name} ({p.batter1Runs} off {p.batter1Balls}b)
                      </span>
                      <span className="font-mono text-primary font-black text-sm">
                        {p.totalRuns} runs ({p.totalBalls}b)
                      </span>
                      <span>
                        {p.batter2Name} ({p.batter2Runs} off {p.batter2Balls}b)
                      </span>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full h-2 rounded-full bg-[#121622] overflow-hidden flex">
                      <div
                        className="h-full bg-primary transition-all"
                        style={{ width: `${b1Ratio}%` }}
                      />
                      <div
                        className="h-full bg-amber-500 transition-all"
                        style={{ width: `${100 - b1Ratio}%` }}
                      />
                    </div>

                    {p.isCurrent && (
                      <span className="inline-block px-2 py-0.5 rounded bg-surface-elevated text-primary border border-primary/30 text-[10px] font-bold">
                        Current Unbroken Stand
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

