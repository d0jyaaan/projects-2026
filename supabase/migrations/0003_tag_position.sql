-- 0003: keep the tag file's order (syllabus order) so the app can list chapters in order.
alter table public.tags add column if not exists position int not null default 0;
create index if not exists tags_subject_position on public.tags (subject, position);
