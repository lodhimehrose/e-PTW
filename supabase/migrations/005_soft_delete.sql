-- Submissions moved to "Deleted" keep a timestamp and are purged after 30 days.
alter table public.submissions add column if not exists deleted_at timestamptz;
create index if not exists submissions_deleted_at_idx on public.submissions (deleted_at) where deleted_at is not null;
