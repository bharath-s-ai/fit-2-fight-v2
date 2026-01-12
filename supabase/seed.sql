-- Demo Members
insert into members (id, name, mobile, plan, status, join_date, end_date)
values
(gen_random_uuid(), 'Ravi Kumar', '9876543210', 'monthly', 'active', now() - interval '10 days', now() + interval '20 days'),
(gen_random_uuid(), 'Arjun Singh', '9123456789', 'quarterly', 'active', now() - interval '40 days', now() + interval '50 days'),
(gen_random_uuid(), 'Karthik', '9988776655', 'monthly', 'expired', now() - interval '60 days', now() - interval '5 days');

-- Demo Payments
insert into payments (member_name, amount, method, paid_date)
values
('Ravi Kumar', 1500, 'cash', now() - interval '10 days'),
('Arjun Singh', 4000, 'upi', now() - interval '35 days'),
('Karthik', 1500, 'cash', now() - interval '60 days');

-- Demo Attendance
insert into attendance (member_name, check_in, check_out)
values
('Ravi Kumar', now() - interval '2 hours', now() - interval '1 hour'),
('Arjun Singh', now() - interval '3 hours', now() - interval '2 hours'),
('Karthik', now() - interval '1 day', now() - interval '23 hours');