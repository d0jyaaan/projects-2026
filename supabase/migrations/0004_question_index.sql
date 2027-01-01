-- 0004: light columns so the app can download a small index of every
-- question and fetch the full text only when a question is opened.
alter table public.questions
  add column if not exists has_figure boolean generated always as (jsonb_array_length(figures) > 0) stored,
  add column if not exists marks int;   -- 1 for MCQ, sum of part marks for structured (set by the sync script)
