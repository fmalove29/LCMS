-- Run ONLY from the project administrator's Supabase SQL Editor.
-- First create your actual owner login in Authentication > Users.
-- Replace the UUID placeholder with that Auth user's UUID before running.
-- Never expose this operation as a public RPC or grant clients access to this table.
insert into private.staff_members (user_id, role, active)
values ('REPLACE_WITH_OWNER_AUTH_USER_UUID'::uuid, 'owner', true)
on conflict (user_id) do update set role = excluded.role, active = true;

-- To authorize another staff member, use their actual Auth UUID and role 'staff'.
-- Customers are linked using customers.auth_user_id from the web enrollment form.
