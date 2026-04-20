create table if not exists public.event_cases (
  id uuid primary key default gen_random_uuid(),
  case_code text not null unique,
  source_type text not null,
  source_record_id uuid,
  title text not null,
  summary text,
  public_details text,
  internal_notes text,
  webhook_title text,
  webhook_description text,
  webhook_payload jsonb not null default '{}'::jsonb,
  webhook_sent boolean not null default false,
  webhook_sent_at timestamptz,
  status text not null default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.event_cases enable row level security;

create policy "Anyone can read event cases"
on public.event_cases
for select
using (true);

create policy "Auth users can insert event cases"
on public.event_cases
for insert
with check (auth.uid() is not null);

create policy "Auth users can update event cases"
on public.event_cases
for update
using (auth.uid() is not null);

create policy "Auth users can delete event cases"
on public.event_cases
for delete
using (auth.uid() is not null);

alter table public.downtime_incidents add column if not exists case_id uuid;
alter table public.uptime_records add column if not exists case_id uuid;
alter table public.external_health_checks add column if not exists case_id uuid;

alter table public.downtime_incidents
  add constraint downtime_incidents_case_id_fkey
  foreign key (case_id) references public.event_cases(id) on delete set null;

alter table public.uptime_records
  add constraint uptime_records_case_id_fkey
  foreign key (case_id) references public.event_cases(id) on delete set null;

alter table public.external_health_checks
  add constraint external_health_checks_case_id_fkey
  foreign key (case_id) references public.event_cases(id) on delete set null;

create index if not exists idx_event_cases_case_code on public.event_cases(case_code);
create index if not exists idx_event_cases_source_type on public.event_cases(source_type);
create index if not exists idx_downtime_incidents_case_id on public.downtime_incidents(case_id);
create index if not exists idx_uptime_records_case_id on public.uptime_records(case_id);
create index if not exists idx_external_health_checks_case_id on public.external_health_checks(case_id);

drop trigger if exists update_event_cases_updated_at on public.event_cases;
create trigger update_event_cases_updated_at
before update on public.event_cases
for each row
execute function public.update_updated_at_column();