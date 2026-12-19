-- SMA team users of the admin panel, with their role and permissions (server-only).
create table if not exists public.team_members (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text,
  job_title text,
  role text not null default 'Viewer',
  permissions text[] not null default '{}',
  active boolean not null default true,
  invited_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.team_members enable row level security;
