-- =============================================================================
-- LexaNusa — Konsultasi Advokat Mitra (Production Supabase Schema)
-- Compliant with UU Advokat No. 18/2003 (Pasal 19) & UU PDP No. 27/2022
-- =============================================================================

-- 1. Partner Lawyers Directory (Verified Advocates)
create table if not exists public.partner_lawyers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  full_name text not null,
  law_firm text not null,
  city text not null,
  province text not null,
  bar_association text not null check (bar_association in ('PERADI', 'KAI', 'AAI', 'IKAPI')),
  license_number text not null,
  license_verified boolean not null default false,
  experience_years integer not null default 1,
  rating numeric(2,1) not null default 5.0,
  completed_sessions integer not null default 0,
  response_sla_minutes integer not null default 3,
  availability_status text not null default 'online' check (availability_status in ('online', 'sibuk', 'jadwal')),
  specialties text[] not null default '{}',
  languages text[] not null default '{Indonesia}',
  education text,
  bio text,
  pricing_packages jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Corporate Consultation Wallets (Enterprise Billing)
create table if not exists public.corporate_wallets (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  company_name text not null,
  total_quota integer not null default 10,
  used_quota integer not null default 0,
  monthly_budget_idr bigint not null default 5000000,
  department_allocations jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Consultation Sessions (Escrow + Conflict Check + Timer)
create table if not exists public.consultation_sessions (
  id uuid primary key default gen_random_uuid(),
  ticket_number text unique not null,
  client_user_id uuid references auth.users(id) on delete set null,
  lawyer_id uuid references public.partner_lawyers(id) on delete restrict,
  corporate_wallet_id uuid references public.corporate_wallets(id) on delete set null,
  package_id text not null,
  package_name text not null,
  duration_minutes integer not null default 30,
  lawyer_fee_idr bigint not null default 0,
  platform_fee_idr bigint not null default 0,
  total_idr bigint not null default 0,
  payment_method text not null,
  escrow_status text not null default 'held' check (escrow_status in ('held', 'released', 'refunded')),
  case_topic text not null,
  opposing_party text,
  conflict_check_passed boolean not null default true,
  confidentiality_consent_at timestamptz not null default now(),
  status text not null default 'active' check (status in ('active', 'completed', 'cancelled')),
  started_at timestamptz not null default now(),
  expires_at timestamptz not null,
  rating integer check (rating between 1 and 5),
  review_text text,
  created_at timestamptz not null default now()
);

-- 4. Consultation Messages (Text, Voice Notes, Images, PDF/DOCX, Advisory Notes)
create table if not exists public.consultation_messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.consultation_sessions(id) on delete cascade,
  sender_role text not null check (sender_role in ('client', 'lawyer', 'system')),
  sender_name text not null,
  kind text not null default 'text' check (kind in ('text', 'voice', 'image', 'file', 'advisory_note', 'draft_recommendation')),
  body text not null default '',
  storage_path text, -- Private Supabase Storage bucket path (bucket: consultation-media)
  audio_duration_sec integer,
  audio_transcript text,
  attachment_name text,
  attachment_mime text,
  pii_masked boolean not null default false,
  metadata jsonb not null default '{}'::jsonb,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- 5. Partner Advocate Onboarding Applications
create table if not exists public.advocate_applications (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  bar_association text not null,
  license_number text not null,
  city text not null,
  specialties text not null,
  proposed_rate_30 bigint not null,
  proposed_rate_60 bigint not null,
  bank_account_info text not null,
  ktpa_storage_path text,
  bas_storage_path text,
  review_status text not null default 'pending' check (review_status in ('pending', 'verified', 'rejected')),
  created_at timestamptz not null default now()
);

-- =============================================================================
-- ROW LEVEL SECURITY (RLS) — STRICT CLIENT-LAWYER CONFIDENTIALITY (UU 18/2003)
-- =============================================================================
alter table public.partner_lawyers enable row level security;
alter table public.corporate_wallets enable row level security;
alter table public.consultation_sessions enable row level security;
alter table public.consultation_messages enable row level security;
alter table public.advocate_applications enable row level security;

-- Public read for verified partner directory
create policy "public_read_verified_lawyers"
  on public.partner_lawyers for select
  using (license_verified = true);

-- Only participating client or assigned partner lawyer can read/update their session
create policy "session_participants_only"
  on public.consultation_sessions for all
  using (
    auth.uid() = client_user_id
    or auth.uid() in (select user_id from public.partner_lawyers where id = lawyer_id)
  );

-- Only participating client or assigned partner lawyer can read/insert messages
create policy "message_participants_only"
  on public.consultation_messages for all
  using (
    session_id in (
      select id from public.consultation_sessions
      where auth.uid() = client_user_id
         or auth.uid() in (select user_id from public.partner_lawyers where id = lawyer_id)
    )
  );

-- =============================================================================
-- REALTIME & STORAGE SETUP NOTES (Run in Supabase Dashboard):
-- 1. Enable Realtime replication on: public.consultation_messages, public.consultation_sessions
-- 2. Create private Storage bucket: 'consultation-media' (max 10MB, mime: image/*, audio/*, application/pdf, .docx)
-- 3. Generate short-lived signed URLs (300s) for voice notes & evidence photos.
-- =============================================================================
