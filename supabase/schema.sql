-- ====================================================================
-- SKYHIGH CRICKET - SUPABASE POSTGRESQL DATABASE SCHEMA
-- ====================================================================

-- 1. Profiles (User Accounts & Roles)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'scorer' CHECK (role IN ('admin', 'creator', 'scorer', 'spectator')),
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Teams
CREATE TABLE IF NOT EXISTS public.teams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  logo_url TEXT,
  primary_color TEXT NOT NULL DEFAULT '#10B981',
  secondary_color TEXT DEFAULT '#059669',
  captain_id UUID,
  wicketkeeper_id UUID,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Players
CREATE TABLE IF NOT EXISTS public.players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  short_name TEXT,
  avatar_url TEXT,
  jersey_number INTEGER,
  role TEXT NOT NULL DEFAULT 'All-rounder' CHECK (role IN ('Batsman', 'Bowler', 'All-rounder', 'Wicketkeeper')),
  batting_style TEXT DEFAULT 'Right-hand bat',
  bowling_style TEXT DEFAULT 'Right-arm fast',
  team_id UUID REFERENCES public.teams(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Team Players (Many-to-Many membership)
CREATE TABLE IF NOT EXISTS public.team_players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  player_id UUID NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  is_captain BOOLEAN DEFAULT FALSE,
  is_wicketkeeper BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(team_id, player_id)
);

-- 5. Matches
CREATE TABLE IF NOT EXISTS public.matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  tournament_name TEXT,
  venue TEXT NOT NULL,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  format TEXT NOT NULL CHECK (format IN ('T10', 'T20', 'ODI', 'Test', 'Custom')),
  type TEXT NOT NULL CHECK (type IN ('Tennis Ball', 'Leather Ball', 'Gully Cricket', 'Box Cricket', 'Turf Cricket')),
  status TEXT NOT NULL DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'live', 'completed', 'abandoned')),
  team_a_id UUID NOT NULL REFERENCES public.teams(id),
  team_b_id UUID NOT NULL REFERENCES public.teams(id),
  toss_winner_id UUID REFERENCES public.teams(id),
  toss_decision TEXT CHECK (toss_decision IN ('bat', 'bowl')),
  settings JSONB NOT NULL DEFAULT '{"totalOvers": 20, "wicketsPerInnings": 10, "maxOversPerBowler": 4, "wideRuns": 1, "noBallRuns": 1, "isFreeHitEnabled": true, "rebowlingWides": true, "rebowlingNoBalls": true}'::jsonb,
  current_innings_number INTEGER DEFAULT 1,
  winner_team_id UUID REFERENCES public.teams(id),
  result_summary TEXT,
  man_of_the_match_player_id UUID REFERENCES public.players(id),
  joker_player_ids UUID[] DEFAULT '{}',
  share_code TEXT UNIQUE,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Match Players (Squads & Playing XI)
-- Supports regular players (associated with one team) and Joker players (associated with both teams)
CREATE TABLE IF NOT EXISTS public.match_players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  team_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  player_id UUID NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  is_playing_xi BOOLEAN DEFAULT TRUE,
  is_joker BOOLEAN DEFAULT FALSE,
  batting_order INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(match_id, team_id, player_id)
);

-- 7. Innings
CREATE TABLE IF NOT EXISTS public.innings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  innings_number INTEGER NOT NULL CHECK (innings_number IN (1, 2)),
  batting_team_id UUID NOT NULL REFERENCES public.teams(id),
  bowling_team_id UUID NOT NULL REFERENCES public.teams(id),
  total_runs INTEGER DEFAULT 0,
  total_wickets INTEGER DEFAULT 0,
  legal_deliveries INTEGER DEFAULT 0,
  is_completed BOOLEAN DEFAULT FALSE,
  completion_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(match_id, innings_number)
);

-- 8. Ball Events (Authoritative Single Source of Truth for Deliveries)
CREATE TABLE IF NOT EXISTS public.ball_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  innings_id UUID NOT NULL REFERENCES public.innings(id) ON DELETE CASCADE,
  innings_number INTEGER NOT NULL,
  event_sequence INTEGER NOT NULL,
  over_number INTEGER NOT NULL,
  delivery_number INTEGER NOT NULL,
  striker_id UUID NOT NULL REFERENCES public.players(id),
  non_striker_id UUID NOT NULL REFERENCES public.players(id),
  bowler_id UUID NOT NULL REFERENCES public.players(id),
  batter_runs INTEGER NOT NULL DEFAULT 0,
  extra_type TEXT NOT NULL DEFAULT 'none' CHECK (extra_type IN ('none', 'wide', 'noBall', 'bye', 'legBye', 'penalty')),
  extra_runs INTEGER NOT NULL DEFAULT 0,
  total_runs INTEGER NOT NULL DEFAULT 0,
  is_legal_delivery BOOLEAN NOT NULL DEFAULT TRUE,
  is_wicket BOOLEAN NOT NULL DEFAULT FALSE,
  dismissal_type TEXT CHECK (dismissal_type IN ('bowled', 'caught', 'caught_and_bowled', 'lbw', 'run_out', 'stumped', 'hit_wicket', 'retired_hurt', 'retired_out', 'obstructing_the_field', 'timed_out')),
  dismissed_player_id UUID REFERENCES public.players(id),
  fielder_id UUID REFERENCES public.players(id),
  is_boundary_four BOOLEAN DEFAULT FALSE,
  is_boundary_six BOOLEAN DEFAULT FALSE,
  is_free_hit BOOLEAN DEFAULT FALSE,
  commentary_text TEXT,
  revision_number INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(match_id, innings_number, event_sequence)
);

-- 9. Commentary (Cricbuzz-Style Ball-by-Ball Live Narration)
CREATE TABLE IF NOT EXISTS public.commentary (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  innings_id TEXT,
  innings_number INTEGER NOT NULL,
  ball_event_id UUID REFERENCES public.ball_events(id) ON DELETE CASCADE,
  over_number INTEGER NOT NULL,
  legal_delivery_number INTEGER NOT NULL,
  batter_id UUID REFERENCES public.players(id),
  bowler_id UUID REFERENCES public.players(id),
  batting_team_id UUID REFERENCES public.teams(id),
  delivery_result TEXT NOT NULL DEFAULT 'DOT BALL',
  commentary_text TEXT NOT NULL,
  delivery_type TEXT,
  shot_type TEXT,
  shot_direction TEXT,
  fielder_id UUID REFERENCES public.players(id),
  author_id UUID REFERENCES public.profiles(id),
  score_after_delivery TEXT,
  is_highlight BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(ball_event_id)
);

CREATE INDEX IF NOT EXISTS idx_commentary_match_innings ON public.commentary(match_id, innings_number);
CREATE INDEX IF NOT EXISTS idx_commentary_ball_event ON public.commentary(ball_event_id);

-- 10. Match Permissions
CREATE TABLE IF NOT EXISTS public.match_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  permission TEXT NOT NULL CHECK (permission IN ('admin', 'scorer', 'viewer')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(match_id, user_id)
);

-- 11. Event Revisions (Auditing edits & undos)
CREATE TABLE IF NOT EXISTS public.event_revisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ball_event_id UUID NOT NULL,
  match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  action TEXT NOT NULL CHECK (action IN ('insert', 'update', 'delete', 'undo')),
  previous_state JSONB,
  new_state JSONB,
  performed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for lightning fast queries
CREATE INDEX IF NOT EXISTS idx_ball_events_match_innings ON public.ball_events(match_id, innings_number, event_sequence);
CREATE INDEX IF NOT EXISTS idx_ball_events_striker ON public.ball_events(striker_id);
CREATE INDEX IF NOT EXISTS idx_ball_events_bowler ON public.ball_events(bowler_id);
CREATE INDEX IF NOT EXISTS idx_matches_status ON public.matches(status);
CREATE INDEX IF NOT EXISTS idx_matches_share_code ON public.matches(share_code);

-- Enable Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ball_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commentary ENABLE ROW LEVEL SECURITY;

-- Public / Spectator read-only policy for live matches
CREATE POLICY "Public matches are viewable by everyone" ON public.matches
  FOR SELECT USING (true);

CREATE POLICY "Public ball events are viewable by everyone" ON public.ball_events
  FOR SELECT USING (true);

CREATE POLICY "Public teams are viewable by everyone" ON public.teams
  FOR SELECT USING (true);

CREATE POLICY "Public players are viewable by everyone" ON public.players
  FOR SELECT USING (true);

CREATE POLICY "Public commentary viewable by everyone" ON public.commentary
  FOR SELECT USING (true);

-- Authenticated scorers can insert/update ball events
CREATE POLICY "Scorers can insert ball events" ON public.ball_events
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Scorers can update ball events" ON public.ball_events
  FOR UPDATE USING (auth.uid() IS NOT NULL);

CREATE POLICY "Scorers can delete ball events" ON public.ball_events
  FOR DELETE USING (auth.uid() IS NOT NULL);

