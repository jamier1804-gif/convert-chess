-- ============================================================================
-- 20261026_drop_game_scan.sql — remove the "scan your games" feature's tables
-- Run in: Supabase Dashboard > SQL Editor. Safe to re-run.
-- ============================================================================
--
-- The game scan (/scan, /report/[id], /api/public-scan, /api/my-games and the
-- own-game rounds in Convert It / Hold the Draw) was removed on 2026-10-26.
-- Nothing reads or writes these tables any more.
--
-- public_scan_saves references public_scan_reports, so it goes first.
-- email_preferences is NOT touched: it holds every email opt-out.

DROP TABLE IF EXISTS public.public_scan_saves;
DROP TABLE IF EXISTS public.public_scan_reports;
DROP TABLE IF EXISTS public.training_packs;
