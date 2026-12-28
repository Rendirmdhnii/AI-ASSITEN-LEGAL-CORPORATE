-- =============================================================================
-- LexaNusa — Konsultasi Advokat Mitra (Live Supabase Realtime + Storage Schema)
-- Compliant with UU Advokat No. 18/2003 (Pasal 19) & UU PDP No. 27/2022
-- =============================================================================

-- 1. Partner Law Firms & Solo Advocates Directory (Multi-Group & Multi-Specialty)
create table if not exists public.partner_lawyers (
  id text primary key,
  provider_type text not null default 'law_firm' check (provider_type in ('law_firm', 'individual')),
  name text not null,
  law_firm text not null,
  firm_type text default 'Full-Service Law Firm',
  city text not null,
  branches text[] not null default '{}',
  province text not null,
  bar_association text not null,
  license_status text not null default 'Terverifikasi Mitra',
  experience_years integer not null default 1,
  rating numeric(2,1) not null default 5.0,
  completed_sessions integer not null default 0,
  response_sla_minutes integer not null default 3,
  status text not null default 'online',
  languages text[] not null default '{Indonesia}',
  practice_groups text[] not null default '{}',
  specialty_ids text[] not null default '{}',
  specialties text[] not null default '{}',
  team_advocates jsonb not null default '[]'::jsonb,
  education text,
  bio text,
  pricing_packages jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 2. Corporate Consultation Wallets
create table if not exists public.corporate_wallets (
  id text primary key,
  company_name text not null,
  remaining_sessions integer not null default 10,
  total_sessions integer not null default 12,
  monthly_budget_idr integer not null default 5000000,
  used_budget_idr integer not null default 0,
  updated_at timestamptz not null default now()
);

-- 3. Consultation Sessions
create table if not exists public.consultation_sessions (
  id text primary key,
  ticket_code text unique not null,
  lawyer_id text not null references public.partner_lawyers(id) on delete restrict,
  lawyer_name text not null,
  lawyer_firm text not null,
  client_name text not null,
  package_id text not null,
  package_name text not null,
  duration_minutes integer not null default 30,
  price_idr integer not null default 0,
  platform_fee_idr integer not null default 0,
  total_idr integer not null default 0,
  payment_method text not null,
  payment_status text not null default 'paid',
  case_topic text not null,
  opposing_party text,
  conflict_check_passed boolean not null default true,
  status text not null default 'active',
  rating integer check (rating between 1 and 5),
  review_text text,
  started_at timestamptz not null default now(),
  expires_at timestamptz not null,
  ended_at timestamptz,
  created_at timestamptz not null default now()
);

-- 4. Consultation Messages (Text, Voice Notes, Images, Files, Advisory & Draft Cards)
create table if not exists public.consultation_messages (
  id text primary key,
  session_id text not null references public.consultation_sessions(id) on delete cascade,
  sender_role text not null,
  sender_name text not null,
  message_type text not null default 'text',
  content text not null default '',
  media_url text,
  media_name text,
  media_mime text,
  duration_seconds integer,
  transcript text,
  pdp_masked boolean not null default false,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 5. Partner Law Firm & Solo Advocate Onboarding Applications
create table if not exists public.advocate_applications (
  id uuid primary key default gen_random_uuid(),
  provider_type text not null default 'individual' check (provider_type in ('law_firm', 'individual')),
  full_name text not null,
  law_firm_name text,
  bar_association text not null,
  license_number text not null,
  city text not null,
  practice_groups text[] not null default '{}',
  specialty_ids text[] not null default '{}',
  specialties text[] not null default '{}',
  rate_30_min integer not null default 120000,
  rate_60_min integer not null default 220000,
  bank_account text,
  ktpa_url text,
  bas_url text,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);

-- =============================================================================
-- ROW LEVEL SECURITY & REALTIME PUBLICATION
-- =============================================================================
alter table public.partner_lawyers enable row level security;
alter table public.corporate_wallets enable row level security;
alter table public.consultation_sessions enable row level security;
alter table public.consultation_messages enable row level security;
alter table public.advocate_applications enable row level security;

drop policy if exists "public_read_lawyers" on public.partner_lawyers;
create policy "public_read_lawyers"
  on public.partner_lawyers for select
  using (is_active = true);

drop policy if exists "public_read_sessions" on public.consultation_sessions;
create policy "public_read_sessions"
  on public.consultation_sessions for select
  using (true);

drop policy if exists "public_read_messages" on public.consultation_messages;
create policy "public_read_messages"
  on public.consultation_messages for select
  using (true);

-- Enable Realtime replication
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'consultation_messages'
  ) then
    alter publication supabase_realtime add table public.consultation_messages;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'consultation_sessions'
  ) then
    alter publication supabase_realtime add table public.consultation_sessions;
  end if;
end $$;

-- Storage bucket: consultation-media (public read for cross-device playback/preview, writes via server API)
insert into storage.buckets (id, name, public, file_size_limit)
values ('consultation-media', 'consultation-media', true, 15728640)
on conflict (id) do nothing;
