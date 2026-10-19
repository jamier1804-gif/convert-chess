-- Endgame Rating Test: adaptive graded sessions (kind 'rating') that replace
-- the per-tier Final Challenges. The row's `score` holds the resulting
-- rating; `positions` grows as the server deals each next position.
-- Additive only: old 'exam' rows and level_progress keep counting.
alter table public.level_exams drop constraint if exists level_exams_kind_check;
alter table public.level_exams add constraint level_exams_kind_check
  check (kind in ('exam', 'placement', 'workout', 'skill', 'rating'));

-- A rating test's score is the rating itself (800–2000), not 0–10 solved.
-- The inline column check from 20261016170000 is named level_exams_score_check.
alter table public.level_exams drop constraint if exists level_exams_score_check;
alter table public.level_exams add constraint level_exams_score_check
  check (
    score is null
    or (kind = 'rating' and score between 0 and 3000)
    or (kind <> 'rating' and score between 0 and 10)
  );
