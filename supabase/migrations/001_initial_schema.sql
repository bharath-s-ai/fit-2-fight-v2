-- ===============================
-- MEMBERS TABLE
-- ===============================
create table members (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  mobile text not null,
  plan text not null,
  amount numeric not null,
  start_date date not null,
  end_date date not null,
  status text default 'active',
  is_deleted boolean default false,
  created_at timestamp with time zone default now()
);

-- ===============================
-- ATTENDANCE TABLE
-- ===============================
create table attendance (
  id uuid primary key default gen_random_uuid(),
  member_id uuid references members(id) on delete cascade,
  check_in timestamp,
  check_out timestamp,
  created_at timestamp with time zone default now()
);

-- ===============================
-- PAYMENTS TABLE
-- ===============================
create table payments (
  id uuid primary key default gen_random_uuid(),
  member_id uuid references members(id) on delete cascade,
  amount numeric not null,
  method text,
  paid_at timestamp with time zone default now()
);

-- ===============================
-- INDEXES
-- ===============================
create index idx_attendance_member on attendance(member_id);
create index idx_payments_member on payments(member_id);
create index idx_members_mobile on members(mobile);