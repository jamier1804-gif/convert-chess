-- The moves played so far in each position of a graded session, kept by the
-- server. A turn is only accepted if it extends this line by one learner
-- move, so the browser can't invent the opponent's replies, and a reload
-- resumes the line (and its move count) instead of starting the position over.
--
-- Required order: run BEFORE deploying the build that reads it. That build
-- writes this column on every move, so without it every exam move fails.
alter table public.level_exams
  add column if not exists lines jsonb not null default '{}'::jsonb;
