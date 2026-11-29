-- ====================================================================
-- SKYHIGH CRICKET - SUPABASE CLOUD PERMISSION FIX FOR CROSS-DEVICE SYNC
-- ====================================================================
-- Run this script in your Supabase SQL Editor:
-- 👉 https://supabase.com/dashboard/project/lgxiblgnnanibldmnamm/sql/new
--
-- This allows your laptop and mobile device to seamlessly read, write,
-- update, and synchronize players, teams, and matches in real time.

ALTER TABLE public.players DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.teams DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_players DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.matches DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.match_players DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.innings DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.ball_events DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.commentary DISABLE ROW LEVEL SECURITY;

-- Ensure public access permissions are granted to anon
GRANT ALL ON public.players TO anon, authenticated, service_role;
GRANT ALL ON public.teams TO anon, authenticated, service_role;
GRANT ALL ON public.team_players TO anon, authenticated, service_role;
GRANT ALL ON public.matches TO anon, authenticated, service_role;
GRANT ALL ON public.match_players TO anon, authenticated, service_role;
GRANT ALL ON public.innings TO anon, authenticated, service_role;
GRANT ALL ON public.ball_events TO anon, authenticated, service_role;
GRANT ALL ON public.commentary TO anon, authenticated, service_role;
