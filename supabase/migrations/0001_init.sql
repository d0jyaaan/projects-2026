-- SPM app: question bank + user data (migration 0001, applied 2026-12-19).
-- Question bank tables are public read (anon key). User tables have RLS on
-- with no policies, so only the API (direct Postgres connection) can touch them.

-- ---------- Question bank ----------
create table public.tags (
  subject   text not null,
  id        text not null,
  name      text not null,
  kind      text not null check (kind in ('chapter','concept')),
  form      int,
  aliases   text[] not null default '{}',
  primary key (subject, id)
);

create table public.tag_edges (
  subject  text not null,
  from_tag text not null,
  to_tag   text not null,
  type     text not null check (type in ('part_of','requires','related')),
  primary key (subject, from_tag, to_tag, type),
  foreign key (subject, from_tag) references public.tags (subject, id) on delete cascade,
  foreign key (subject, to_tag)   references public.tags (subject, id) on delete cascade
);

create table public.papers (
  paper_id      text primary key,
  subject       text not null,
  year          int  not null,
  source        text not null,
  set           text,
  paper         text not null,          -- K1, K2
  questions     int,
  answer_scheme boolean not null default false,
  original_file text
);

create table public.questions (
  id            text primary key,       -- FZ-000123, never renumbered
  subject       text not null,
  type          text not null check (type in ('mcq','structured')),
  topic         text not null,
  tags          text[] not null default '{}',
  difficulty    real,
  stem          jsonb not null,
  options       jsonb,
  answer        text,
  answer_source text,
  explanation   jsonb,
  parts         jsonb,
  figures       jsonb not null default '[]',  -- [{path, role, w, h}]
  paper_id      text references public.papers (paper_id),
  year          int,
  number        text,
  page          int,
  fingerprint   text,
  footnotes     jsonb not null default '[]',
  status        text not null default 'draft' check (status in ('draft','approved','rejected')),
  confidence    real,
  created       date,
  updated_at    timestamptz not null default now(),
  foreign key (subject, topic) references public.tags (subject, id)
);
create index questions_subject_topic on public.questions (subject, topic);
create index questions_tags on public.questions using gin (tags);
create index questions_fingerprint on public.questions (fingerprint);

-- One row per subject; the app compares `version` with its cache.
create table public.bank_versions (
  subject        text primary key,
  version        bigint not null default 1,
  question_count int not null default 0,
  updated_at     timestamptz not null default now()
);

alter table public.tags          enable row level security;
alter table public.tag_edges     enable row level security;
alter table public.papers        enable row level security;
alter table public.questions     enable row level security;
alter table public.bank_versions enable row level security;

create policy "public read" on public.tags          for select using (true);
create policy "public read" on public.tag_edges     for select using (true);
create policy "public read" on public.papers        for select using (true);
create policy "public read" on public.bank_versions for select using (true);
-- Drafts are visible until a review step exists; then change to status = 'approved'.
create policy "public read" on public.questions     for select using (status <> 'rejected');

-- The project does not grant API access to new tables automatically.
grant usage on schema public to anon, authenticated;
grant select on public.tags, public.tag_edges, public.papers, public.questions, public.bank_versions
  to anon, authenticated;

-- ---------- User data (API only) ----------
create table public.users (
  id                      bigint generated always as identity primary key,
  firebase_uid            text not null unique,
  email                   text not null,
  display_name            text,
  created_at              timestamp not null default (now() at time zone 'utc'),
  stripe_customer_id      text,
  subscription_status     text not null default 'free',
  subscription_period_end timestamp,
  grades_used_this_period int not null default 0,
  period_reset_at         timestamp not null
);

create table public.question_progress (
  user_id       bigint not null references public.users (id) on delete cascade,
  question_id   text   not null references public.questions (id) on delete cascade,
  attempts      int    not null default 0,
  correct       int    not null default 0,
  last_choice   text,
  last_correct  boolean,
  last_at       timestamptz,
  done          boolean not null default false,
  done_at       timestamptz,
  bookmarked    boolean not null default false,
  due           timestamptz,
  interval_days int,
  primary key (user_id, question_id)
);
create index question_progress_due on public.question_progress (user_id, due) where due is not null;

create table public.topic_skill (
  user_id bigint not null references public.users (id) on delete cascade,
  subject text   not null,
  topic   text   not null,
  rating  int    not null default 1000,
  primary key (user_id, subject, topic)
);

create table public.attempts (
  id          bigint generated always as identity primary key,
  user_id     bigint not null references public.users (id) on delete cascade,
  question_id text   not null references public.questions (id) on delete cascade,
  topic       text   not null,
  choice      text   not null,
  correct     boolean not null,
  ms          int,
  at          timestamptz not null,
  client_id   text,                     -- dedupes retried offline uploads
  unique (user_id, client_id)
);
create index attempts_user_at on public.attempts (user_id, at desc);
create index attempts_question on public.attempts (question_id);

create table public.practice_prefs (
  user_id     bigint primary key references public.users (id) on delete cascade,
  lang        text not null default 'ms',
  paper_draft jsonb,
  updated_at  timestamptz not null default now()
);

create table public.grade_jobs (
  id         text primary key,
  user_id    bigint not null references public.users (id) on delete cascade,
  status     text not null default 'pending',  -- pending | done | error
  result     jsonb,
  error      text,
  created_at timestamptz not null default now()
);
create index grade_jobs_created on public.grade_jobs (created_at);

alter table public.users             enable row level security;
alter table public.question_progress enable row level security;
alter table public.topic_skill       enable row level security;
alter table public.attempts          enable row level security;
alter table public.practice_prefs    enable row level security;
alter table public.grade_jobs        enable row level security;
-- No policies: anon/authenticated roles get nothing. The API connects as postgres.

-- ---------- Storage ----------
insert into storage.buckets (id, name, public) values ('figures', 'figures', true)
on conflict (id) do nothing;
