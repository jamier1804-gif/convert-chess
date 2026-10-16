-- Endgame Journey: short graded sessions for one skill ("Prove it" after a
-- lesson, "Practise a skill" in Practice), and their XP. Additive only.
alter table public.level_exams drop constraint if exists level_exams_kind_check;
alter table public.level_exams add constraint level_exams_kind_check
  check (kind in ('exam', 'placement', 'workout', 'skill'));

alter table public.xp_events drop constraint if exists xp_events_kind_check;
alter table public.xp_events add constraint xp_events_kind_check
  check (kind in ('lesson', 'challenge', 'exam_pass', 'workout', 'skill', 'day'));
