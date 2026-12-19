-- All tables are read and written by the server only (service role). Row level security
-- with no policies blocks direct access with the public (anon) key.
alter table public.settings enable row level security;
alter table public.counters enable row level security;
alter table public.submissions enable row level security;
alter table public.workers enable row level security;
alter table public.vehicles enable row level security;
alter table public.tools enable row level security;
alter table public.documents enable row level security;
alter table public.revalidations enable row level security;
alter table public.gate_logs enable row level security;
alter table public.audit_log enable row level security;
alter table public.team_members enable row level security;
alter function public.next_ref_no(submission_type) set search_path = public;
