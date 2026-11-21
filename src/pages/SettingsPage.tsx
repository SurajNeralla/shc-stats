import React, { useState } from 'react';
import { useCricket } from '../context/CricketContext';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  Settings,
  Shield,
  Database,
  Wifi,
  WifiOff,
  User,
  Sliders,
  CheckCircle,
  RefreshCw,
  Trash2,
  ExternalLink,
  KeyRound,
  FileCode2
} from 'lucide-react';

export const SettingsPage: React.FC = () => {
  const {
    currentUser,
    switchUserRole,
    isOnline,
    refreshMatches,
    clearEntireDatabase
  } = useCricket();

  const [savedSuccess, setSavedSuccess] = useState(false);
  const [clearedSuccess, setClearedSuccess] = useState(false);
  const [defaultFormat, setDefaultFormat] = useState('T20');
  const [defaultOvers, setDefaultOvers] = useState(20);
  const [defaultWickets, setDefaultWickets] = useState(10);
  const [freeHitEnabled, setFreeHitEnabled] = useState(true);

  const handleSavePreferences = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem(
      'skyhigh_preferences',
      JSON.stringify({ defaultFormat, defaultOvers, defaultWickets, freeHitEnabled })
    );
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2000);
  };

  const handleWipeDatabase = async () => {
    if (
      confirm(
        '⚠️ Are you sure you want to completely wipe all matches, teams, and players from the database? This cannot be undone.'
      )
    ) {
      await clearEntireDatabase();
      setClearedSuccess(true);
      setTimeout(() => setClearedSuccess(false), 4000);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-20 md:pb-8">
      {/* Header */}
      <div className="flex items-center gap-3 p-4 rounded-2xl bg-surface-card border border-border-custom shadow-lg">
        <div className="w-9 h-9 rounded-xl bg-surface-elevated border border-border-custom flex items-center justify-center text-primary">
          <Settings className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-sm font-bold text-white font-display uppercase tracking-wider">
            Application Settings
          </h2>
          <p className="text-[11px] text-text-muted">
            Configure scoring rules, Supabase cloud database, user roles and database resets
          </p>
        </div>
      </div>

      {/* Role & Profile Section */}
      <div className="p-6 rounded-2xl bg-surface-card border border-border-custom space-y-4 shadow-xl">
        <h3 className="text-xs font-bold text-primary uppercase tracking-wider flex items-center gap-2 font-mono">
          <User className="w-4 h-4" />
          <span>Active User & Role-Based Permissions</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-surface-subtle border border-border-custom">
            <p className="text-[11px] text-text-muted">User Identity</p>
            <p className="text-sm font-bold text-white mt-0.5">{currentUser.fullName}</p>
            <p className="text-xs text-text-subtle font-mono">{currentUser.email}</p>
          </div>

          <div className="p-4 rounded-xl bg-surface-subtle border border-border-custom">
            <p className="text-[11px] text-text-muted">Current Role</p>
            <div className="flex items-center gap-2 mt-1">
              <Shield className="w-4 h-4 text-primary" />
              <span className="text-sm font-bold text-primary capitalize font-display">
                {currentUser.role}
              </span>
            </div>
            <p className="text-[10px] text-text-muted mt-1">
              {currentUser.role === 'admin'
                ? 'Full Administrator Rights: Edit and delete matches, override stats, and manage all registries.'
                : currentUser.role === 'spectator'
                ? 'Read-only spectator permissions.'
                : 'Full scoring, editing & undo privileges.'}
            </p>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-text mb-2 font-mono uppercase text-[11px]">
            Switch Operational Role
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(['scorer', 'creator', 'spectator', 'admin'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => switchUserRole(r)}
                className={`py-2 px-3 rounded-xl border text-xs font-bold capitalize transition-all ${
                  currentUser.role === r
                    ? 'bg-primary text-white border-primary shadow-md shadow-primary/25'
                    : 'bg-surface-elevated border-border-custom text-text-muted hover:text-white'
                }`}
              >
                {r === 'scorer' ? 'Lead Scorer' : r}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Supabase Cloud Setup Requirements Card */}
      <div className="p-6 rounded-2xl bg-surface-card border border-border-custom space-y-4 shadow-xl">
        <div className="flex items-center justify-between border-b border-border-custom pb-3">
          <h3 className="text-xs font-bold text-primary uppercase tracking-wider flex items-center gap-2 font-mono">
            <KeyRound className="w-4 h-4 text-primary" />
            <span>Supabase Cloud Integration Requirements</span>
          </h3>
          <span
            className={`text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full border ${
              isSupabaseConfigured
                ? 'bg-primary/10 text-primary border-primary/30'
                : 'bg-surface-elevated text-text-muted border-border-custom'
            }`}
          >
            {isSupabaseConfigured ? '● Cloud Connected' : '○ Local IndexedDB Mode'}
          </span>
        </div>

        <p className="text-xs text-text-muted leading-relaxed">
          Skyhigh Cricket functions completely offline using high-performance browser <strong>IndexedDB</strong>. To enable live multi-device broadcast streaming, cloud real-time syncing, and persistent backend storage, connect a Supabase project:
        </p>

        <div className="space-y-3">
          <div className="p-3.5 rounded-xl bg-surface-subtle border border-border-custom text-xs space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-white flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-surface-elevated text-primary font-bold text-xs flex items-center justify-center">1</span>
                Create Project
              </span>
              <a
                href="https://supabase.com"
                target="_blank"
                rel="noreferrer"
                className="text-primary hover:underline flex items-center gap-1 font-mono text-[11px]"
              >
                <span>supabase.com</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <p className="text-[11px] text-text-muted pl-6.5">
              Sign up or log in to Supabase and create a new project.
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-surface-subtle border border-border-custom text-xs space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-white flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-surface-elevated text-primary font-bold text-xs flex items-center justify-center">2</span>
                Execute Schema Script
              </span>
              <span className="text-text-subtle font-mono text-[11px]">supabase/schema.sql</span>
            </div>
            <p className="text-[11px] text-text-muted pl-6.5">
              Open the <strong>SQL Editor</strong> in your Supabase dashboard and run the ready SQL script from <code className="text-primary bg-surface-elevated px-1 py-0.5 rounded font-mono">supabase/schema.sql</code>. This creates all 7 tables with RLS and foreign keys.
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-surface-subtle border border-border-custom text-xs space-y-2">
            <span className="font-semibold text-white flex items-center gap-1.5">
              <span className="w-5 h-5 rounded-full bg-surface-elevated text-primary font-bold text-xs flex items-center justify-center">3</span>
              Set Environment Variables (.env)
            </span>
            <p className="text-[11px] text-text-muted pl-6.5">
              Add your Project URL and public anon key from Supabase (Project Settings &rarr; API) into your <code className="text-primary bg-surface-elevated px-1 py-0.5 rounded font-mono">.env</code> file:
            </p>
            <div className="ml-6.5 p-3 rounded-lg bg-surface-elevated font-mono text-[11px] text-text-muted space-y-1 border border-border-custom">
              <p className="text-white">VITE_SUPABASE_URL=https://your-project-id.supabase.co</p>
              <p className="text-white">VITE_SUPABASE_ANON_KEY=eyJh......</p>
            </div>
          </div>
        </div>
      </div>

      {/* Default Match Preferences */}
      <form
        onSubmit={handleSavePreferences}
        className="p-6 rounded-2xl bg-surface-card border border-border-custom space-y-4 shadow-xl"
      >
        <h3 className="text-xs font-bold text-primary uppercase tracking-wider flex items-center gap-2 font-mono">
          <Sliders className="w-4 h-4" />
          <span>Default Match Preferences</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-text mb-1 font-mono uppercase text-[11px]">
              Default Format
            </label>
            <select
              value={defaultFormat}
              onChange={(e) => setDefaultFormat(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-surface-elevated border border-border-custom text-white text-xs outline-none focus:border-primary"
            >
              <option value="T10">T10</option>
              <option value="T20">T20</option>
              <option value="ODI">ODI</option>
              <option value="Test">Test</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-text mb-1 font-mono uppercase text-[11px]">
              Default Overs
            </label>
            <input
              type="number"
              min={1}
              value={defaultOvers}
              onChange={(e) => setDefaultOvers(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl bg-surface-elevated border border-border-custom text-white text-xs outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-text mb-1 font-mono uppercase text-[11px]">
              Wickets per Innings
            </label>
            <input
              type="number"
              min={1}
              max={11}
              value={defaultWickets}
              onChange={(e) => setDefaultWickets(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl bg-surface-elevated border border-border-custom text-white text-xs outline-none focus:border-primary"
            />
          </div>
        </div>

        <label className="flex items-center justify-between p-3.5 rounded-xl bg-surface-subtle border border-border-custom cursor-pointer">
          <span className="text-xs font-semibold text-white">
            Enable Free-Hit by default on No-Balls
          </span>
          <input
            type="checkbox"
            checked={freeHitEnabled}
            onChange={(e) => setFreeHitEnabled(e.target.checked)}
            className="w-4 h-4 accent-primary rounded"
          />
        </label>

        <div className="flex items-center justify-between pt-2">
          {savedSuccess ? (
            <span className="text-xs text-primary font-bold flex items-center gap-1">
              <CheckCircle className="w-4 h-4" /> Preferences saved!
            </span>
          ) : (
            <span />
          )}

          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-xs shadow-md shadow-primary/25 transition-all"
          >
            Save Preferences
          </button>
        </div>
      </form>

      {/* Cloud & Offline Storage Status & Database Reset */}
      <div className="p-6 rounded-2xl bg-surface-card border border-border-custom space-y-4 shadow-xl">
        <h3 className="text-xs font-bold text-primary uppercase tracking-wider flex items-center gap-2 font-mono">
          <Database className="w-4 h-4" />
          <span>Storage & Cloud Database Engine</span>
        </h3>

        <div className="space-y-2 text-xs">
          <div className="flex items-center justify-between p-3.5 rounded-xl bg-surface-subtle border border-border-custom">
            <span className="text-text-muted font-medium">Local Database (IndexedDB)</span>
            <span className="text-white font-mono font-bold">Active & Synced</span>
          </div>

          <div className="flex items-center justify-between p-3.5 rounded-xl bg-surface-subtle border border-border-custom">
            <span className="text-text-muted font-medium">Supabase Cloud PostgreSQL</span>
            <span
              className={`font-mono font-bold ${
                isSupabaseConfigured ? 'text-primary' : 'text-text-muted'
              }`}
            >
              {isSupabaseConfigured ? 'Connected (Realtime)' : 'Local Adapter (Offline First)'}
            </span>
          </div>

          <div className="flex items-center justify-between p-3.5 rounded-xl bg-surface-subtle border border-border-custom">
            <span className="text-text-muted font-medium">Network Telemetry Status</span>
            <span className="font-mono text-white flex items-center gap-1.5 font-bold">
              {isOnline ? (
                <>
                  <Wifi className="w-3.5 h-3.5 text-primary" />
                  <span className="text-primary">Online</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5 text-text-subtle" />
                  <span className="text-text-muted">Offline Mode</span>
                </>
              )}
            </span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-2 pt-2">
          <button
            onClick={refreshMatches}
            className="flex-1 w-full py-2.5 rounded-xl bg-surface-elevated hover:bg-border-custom border border-border-custom text-white text-xs font-bold transition-colors flex items-center justify-center gap-2"
          >
            <RefreshCw className="w-3.5 h-3.5 text-primary" />
            <span>Refresh Database</span>
          </button>

          <button
            onClick={handleWipeDatabase}
            className="flex-1 w-full py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-all shadow-md shadow-primary/25 flex items-center justify-center gap-2"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Wipe Entire Database (Matches, Teams, Players)</span>
          </button>
        </div>

        {clearedSuccess && (
          <p className="text-center text-xs text-primary font-bold flex items-center justify-center gap-1.5 pt-1">
            <CheckCircle className="w-4 h-4" /> Database completely cleared! All matches, teams, and players removed.
          </p>
        )}
      </div>
    </div>
  );
};
