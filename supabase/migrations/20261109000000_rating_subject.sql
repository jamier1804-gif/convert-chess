-- Subject-scoped ratings. A rating test now belongs to a subject (what it
-- measured), so each subject can carry its own level. Every existing row is
-- an endgame test, which the default records.
--
-- Additive and safe to run before or after the code that reads it: the app
-- treats a missing column as "endgames" and only needs this once a second
-- subject becomes ratable. Not applied automatically.
alter table public.level_exams
  add column if not exists subject text not null default 'endgames';

alter table public.level_exams drop constraint if exists level_exams_subject_check;
alter table public.level_exams add constraint level_exams_subject_check
  check (subject in ('endgames', 'tactics', 'openings', 'strategy'));

-- "This player's finished rating tests for one subject", newest first.
create index if not exists level_exams_rating_subject_idx
  on public.level_exams (user_id, subject, finished_at desc)
  where kind = 'rating' and finished_at is not null;
