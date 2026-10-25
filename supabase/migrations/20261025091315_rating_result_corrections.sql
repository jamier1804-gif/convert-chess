-- One-position retries from a completed Endgame Rating Test. Corrections are
-- deliberately their own session kind so they can use the existing
-- server-graded board without becoming Elo/mastery evidence.

alter table public.level_exams drop constraint if exists level_exams_kind_check;
alter table public.level_exams add constraint level_exams_kind_check
  check (kind in ('exam', 'placement', 'workout', 'skill', 'rating', 'correction'));
