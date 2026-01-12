-- Enable RLS
alter table members enable row level security;
alter table attendance enable row level security;
alter table payments enable row level security;

-- ===============================
-- MEMBERS POLICIES
-- ===============================
create policy "Allow all for authenticated users"
on members
for all
using (auth.role() = 'authenticated');

-- ===============================
-- ATTENDANCE POLICIES
-- ===============================
create policy "Allow all for authenticated users"
on attendance
for all
using (auth.role() = 'authenticated');

-- ===============================
-- PAYMENTS POLICIES
-- ===============================
create policy "Allow all for authenticated users"
on payments
for all
using (auth.role() = 'authenticated');