-- Proposal Generator: initial schema

create type proposal_status as enum ('draft', 'published', 'signed', 'paid');

create table proposals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  slug text unique,
  title text not null,
  client_name text,
  client_email text,
  status proposal_status not null default 'draft',
  content jsonb not null default '[]'::jsonb,
  total_amount numeric(12, 2),
  currency text not null default 'usd',
  deposit_percent numeric(5, 2),
  ai_generation_prompt text,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index proposals_user_id_idx on proposals(user_id);
create index proposals_slug_idx on proposals(slug);

create table proposal_signatures (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid not null references proposals(id) on delete cascade,
  signer_name text not null,
  signature_type text not null check (signature_type in ('typed', 'drawn')),
  signature_data text not null,
  signer_ip text,
  signed_at timestamptz not null default now()
);

create index proposal_signatures_proposal_id_idx on proposal_signatures(proposal_id);

create table proposal_payments (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid not null references proposals(id) on delete cascade,
  stripe_checkout_session_id text unique,
  stripe_payment_intent_id text,
  amount numeric(12, 2) not null,
  currency text not null,
  payment_type text not null check (payment_type in ('deposit', 'full')),
  status text not null default 'pending' check (status in ('pending', 'succeeded', 'failed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index proposal_payments_proposal_id_idx on proposal_payments(proposal_id);

-- Keep updated_at current on row changes
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger proposals_set_updated_at
  before update on proposals
  for each row execute function set_updated_at();

create trigger proposal_payments_set_updated_at
  before update on proposal_payments
  for each row execute function set_updated_at();

-- Row Level Security
-- The public proposal page (/p/[slug]) never talks to Supabase directly;
-- all public reads/writes go through Next.js Route Handlers using the
-- service role key, which bypasses RLS entirely. These policies are the
-- owner-facing dashboard boundary plus defense-in-depth.

alter table proposals enable row level security;

create policy "owner_full_access" on proposals
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "public_read_published" on proposals
  for select
  using (status <> 'draft' and slug is not null);

alter table proposal_signatures enable row level security;

create policy "owner_read_signatures" on proposal_signatures
  for select
  using (
    exists (
      select 1 from proposals p
      where p.id = proposal_signatures.proposal_id
      and p.user_id = auth.uid()
    )
  );

alter table proposal_payments enable row level security;

create policy "owner_read_payments" on proposal_payments
  for select
  using (
    exists (
      select 1 from proposals p
      where p.id = proposal_payments.proposal_id
      and p.user_id = auth.uid()
    )
  );

-- No insert/update/delete policies exist for proposal_signatures or
-- proposal_payments: those tables can only be written by server-side
-- routes using the service role key.
