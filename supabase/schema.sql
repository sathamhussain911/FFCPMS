-- ============================================================
-- FFC Purchase Management System — Supabase Database Schema
-- Run this in your Supabase SQL Editor (Project > SQL Editor)
-- ============================================================

-- ── Extensions ──────────────────────────────────────────────
create extension if not exists "uuid-ossp";

-- ── Clean slate (drop in reverse dependency order) ──────────
drop table if exists notifications        cascade;
drop table if exists history_entries      cascade;
drop table if exists attachments          cascade;
drop table if exists quotations           cascade;
drop table if exists pr_items             cascade;
drop table if exists purchase_requests    cascade;
drop table if exists users                cascade;
drop type  if exists user_role            cascade;
drop type  if exists pr_status            cascade;
drop type  if exists priority_level       cascade;
drop type  if exists delivery_status      cascade;

-- ── Enums ────────────────────────────────────────────────────
create type user_role as enum (
  'requester', 'line_manager', 'purchase_executive',
  'purchase_department', 'admin'
);

create type pr_status as enum (
  'draft', 'pending_manager_1', 'quotation_sourcing',
  'requester_review', 'pending_manager_2', 'order_placed',
  'pending_ack', 'completed', 'rejected', 'delivery_issue'
);

create type priority_level as enum ('low', 'medium', 'high', 'urgent');

create type delivery_status as enum ('full', 'partial', 'delayed');

-- ── Users ────────────────────────────────────────────────────
create table users (
  id           uuid primary key references auth.users on delete cascade,
  email        text not null unique,
  full_name    text not null,
  role         user_role not null default 'requester',
  department   text not null default '',
  avatar_url   text,
  manager_id   uuid references users(id),
  is_active    boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

alter table users enable row level security;

-- Users can read all active users (needed for manager lookup etc.)
create policy "Users can read all active users"
  on users for select using (is_active = true);

-- Users can update their own profile
create policy "Users can update own profile"
  on users for update using (auth.uid() = id);

-- Admin can do everything
create policy "Admins have full access to users"
  on users for all using (
    exists (select 1 from users u where u.id = auth.uid() and u.role = 'admin')
  );

-- ── Purchase Requests ────────────────────────────────────────
create table purchase_requests (
  id                      uuid primary key default uuid_generate_v4(),
  pr_number               text not null unique,
  title                   text not null,
  department              text not null,
  requester_id            uuid not null references users(id),
  manager_id              uuid not null references users(id),
  priority                priority_level not null default 'medium',
  status                  pr_status not null default 'draft',
  justification           text not null,
  required_by             date not null,
  notes                   text,
  total_estimated         numeric(12,2) not null default 0,
  -- Manager 1
  manager_comment         text,
  rejection_reason        text,
  manager_approved_at     timestamptz,
  -- Manager 2
  second_approval_at      timestamptz,
  second_approval_comment text,
  -- Quotation selection
  selected_quotation_id   uuid,  -- FK added after quotations table
  selection_reason        text,
  -- PO
  po_number               text unique,
  order_placed_at         timestamptz,
  order_placed_by         uuid references users(id),
  supplier_reference      text,
  -- Delivery
  delivery_status         delivery_status,
  delivery_date           date,
  delivery_note_ref       text,
  delivery_discrepancy    text,
  -- Acknowledgement
  ack_status              text check (ack_status in ('ok', 'issue')),
  ack_date                date,
  ack_note                text,
  -- Meta
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);

alter table purchase_requests enable row level security;

-- Requesters see their own PRs
create policy "Requesters see own PRs"
  on purchase_requests for select
  using (requester_id = auth.uid());

-- Managers see PRs assigned to them
create policy "Managers see their team PRs"
  on purchase_requests for select
  using (
    manager_id = auth.uid() or
    exists (select 1 from users u where u.id = auth.uid() and u.role in ('line_manager', 'purchase_executive', 'purchase_department', 'admin'))
  );

-- Requesters can insert their own PRs
create policy "Requesters can create PRs"
  on purchase_requests for insert
  with check (requester_id = auth.uid());

-- Updates: requester can update draft; others based on role via function
create policy "PR updates allowed"
  on purchase_requests for update
  using (true);  -- Fine-grained control handled in application layer

-- ── PR Items ─────────────────────────────────────────────────
create table pr_items (
  id                  uuid primary key default uuid_generate_v4(),
  pr_id               uuid not null references purchase_requests(id) on delete cascade,
  name                text not null,
  description         text,
  quantity            numeric(10,3) not null,
  unit                text not null default 'Unit',
  estimated_unit_price numeric(12,2) not null default 0,
  total_estimated     numeric(12,2) generated always as (quantity * estimated_unit_price) stored,
  sort_order          int not null default 0,
  created_at          timestamptz not null default now()
);

alter table pr_items enable row level security;
create policy "PR items visible to PR viewers" on pr_items for all using (true);

-- ── Attachments ──────────────────────────────────────────────
create table attachments (
  id          uuid primary key default uuid_generate_v4(),
  pr_id       uuid not null references purchase_requests(id) on delete cascade,
  name        text not null,
  size        bigint not null default 0,
  mime_type   text,
  storage_path text not null,
  url         text,
  uploaded_by uuid references users(id),
  created_at  timestamptz not null default now()
);

alter table attachments enable row level security;
create policy "Attachments visible to all authenticated" on attachments for all using (true);

-- ── Quotations ───────────────────────────────────────────────
create table quotations (
  id                  uuid primary key default uuid_generate_v4(),
  pr_id               uuid not null references purchase_requests(id) on delete cascade,
  vendor_name         text not null,
  vendor_contact      text not null,
  vendor_email        text,
  unit_price          numeric(12,2) not null,
  total_amount        numeric(12,2) not null,
  delivery_lead_time  text not null,
  payment_terms       text not null,
  validity_date       date not null,
  notes               text,
  is_recommended      boolean not null default false,
  created_by          uuid references users(id),
  created_at          timestamptz not null default now()
);

alter table quotations enable row level security;
create policy "Quotations visible to all authenticated" on quotations for all using (true);

-- Now add FK from purchase_requests to quotations
alter table purchase_requests
  add constraint fk_selected_quotation
  foreign key (selected_quotation_id) references quotations(id) deferrable initially deferred;

-- ── History / Audit Trail ────────────────────────────────────
create table history_entries (
  id               uuid primary key default uuid_generate_v4(),
  pr_id            uuid not null references purchase_requests(id) on delete cascade,
  action           text not null,
  performed_by     uuid references users(id),
  performed_by_name text not null,
  note             text,
  created_at       timestamptz not null default now()
);

alter table history_entries enable row level security;
create policy "History visible to all authenticated" on history_entries for all using (true);

-- ── Notifications ────────────────────────────────────────────
create table notifications (
  id         uuid primary key default uuid_generate_v4(),
  user_id    uuid not null references users(id) on delete cascade,
  pr_id      uuid references purchase_requests(id) on delete cascade,
  pr_number  text,
  message    text not null,
  is_read    boolean not null default false,
  created_at timestamptz not null default now()
);

alter table notifications enable row level security;

create policy "Users see own notifications"
  on notifications for select using (user_id = auth.uid());

create policy "Users update own notifications"
  on notifications for update using (user_id = auth.uid());

create policy "System can insert notifications"
  on notifications for insert with check (true);

-- ── Indexes ──────────────────────────────────────────────────
create index idx_pr_requester   on purchase_requests(requester_id);
create index idx_pr_manager     on purchase_requests(manager_id);
create index idx_pr_status      on purchase_requests(status);
create index idx_pr_created     on purchase_requests(created_at desc);
create index idx_items_pr       on pr_items(pr_id);
create index idx_quotations_pr  on quotations(pr_id);
create index idx_history_pr     on history_entries(pr_id);
create index idx_history_date   on history_entries(created_at desc);
create index idx_notif_user     on notifications(user_id);
create index idx_notif_unread   on notifications(user_id, is_read) where is_read = false;

-- ── Auto-update updated_at ───────────────────────────────────
create or replace function update_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trg_pr_updated_at
  before update on purchase_requests
  for each row execute function update_updated_at();

create trigger trg_users_updated_at
  before update on users
  for each row execute function update_updated_at();

-- ── PR number sequence function ───────────────────────────────
create or replace function generate_pr_number()
returns text language plpgsql as $$
declare
  year_str text := to_char(now(), 'YYYY');
  seq_num  int;
  pr_num   text;
begin
  select count(*) + 1 into seq_num
  from purchase_requests
  where extract(year from created_at) = extract(year from now());

  pr_num := 'PR-' || year_str || '-' || lpad(seq_num::text, 4, '0');
  return pr_num;
end;
$$;

-- ── PO number function ────────────────────────────────────────
create or replace function generate_po_number()
returns text language plpgsql as $$
declare
  year_str text := to_char(now(), 'YYYY');
  seq_num  int;
begin
  select count(*) + 1 into seq_num
  from purchase_requests
  where po_number is not null
    and extract(year from order_placed_at) = extract(year from now());

  return 'PO-' || year_str || '-' || lpad(seq_num::text, 4, '0');
end;
$$;

-- ── Seed: Demo Users ──────────────────────────────────────────
-- NOTE: Run these AFTER creating auth users via Supabase Auth dashboard
-- or via the seed script in scripts/seed-users.ts
-- The UUIDs below are placeholders — replace with actual auth.users UUIDs

-- Example seed (replace UUIDs after creating auth users):
/*
insert into users (id, email, full_name, role, department) values
  ('UUID_FROM_AUTH_1', 'requester@ffc.ae',  'Majeed Al-Rashidi',    'requester',           'Information Technology'),
  ('UUID_FROM_AUTH_2', 'manager@ffc.ae',    'Satham Hussain',       'line_manager',        'Information Technology'),
  ('UUID_FROM_AUTH_3', 'purchexec@ffc.ae',  'Purchase Executive',   'purchase_executive',  'Procurement'),
  ('UUID_FROM_AUTH_4', 'purchdept@ffc.ae',  'Purchase Department',  'purchase_department', 'Procurement'),
  ('UUID_FROM_AUTH_5', 'admin@ffc.ae',      'IT Administrator',     'admin',               'Information Technology');

-- Link requester to manager:
update users set manager_id = 'UUID_FROM_AUTH_2' where email = 'requester@ffc.ae';
*/
