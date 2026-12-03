-- Reserve an Auth UUID before contacting Auth so retries can recover safely.
-- Passwords never enter these functions, customer rows or command receipts.
create table private.customer_enrollments (
  actor_id uuid not null references auth.users(id) on delete cascade,
  request_id uuid not null,
  auth_user_id uuid not null default gen_random_uuid() unique,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  primary key (actor_id, request_id)
);
alter table private.customer_enrollments enable row level security;
revoke all on private.customer_enrollments from public, anon, authenticated;
create policy internal_customer_enrollments_deny on private.customer_enrollments
  for all to authenticated using (false) with check (false);

create function private.prepare_customer_enrollment(p_payload jsonb, p_request_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_actor uuid := auth.uid();
  v_payload jsonb;
  v_reserved private.customer_enrollments%rowtype;
begin
  if v_actor is null or not private.is_staff() then
    raise exception 'Staff access is required.' using errcode = '42501';
  end if;
  if p_request_id is null or p_payload is null or jsonb_typeof(p_payload) <> 'object'
     or p_payload - array['firstName','lastName','email','mobile','address','creditLimit','accountStatus'] <> '{}'::jsonb
     or jsonb_typeof(p_payload->'firstName') is distinct from 'string'
     or jsonb_typeof(p_payload->'lastName') is distinct from 'string'
     or jsonb_typeof(p_payload->'email') is distinct from 'string'
     or length(trim(p_payload->>'firstName')) not between 1 and 100
     or length(trim(p_payload->>'lastName')) not between 1 and 100
     or length(p_payload->>'email') > 254
     or trim(p_payload->>'email') !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
     or (p_payload ? 'mobile' and jsonb_typeof(p_payload->'mobile') <> 'string')
     or (p_payload ? 'address' and jsonb_typeof(p_payload->'address') <> 'string')
     or length(coalesce(p_payload->>'mobile','')) > 40
     or length(coalesce(p_payload->>'address','')) > 1000
     or jsonb_typeof(p_payload->'creditLimit') is distinct from 'number'
     or coalesce(p_payload->>'creditLimit','') !~ '^[0-9]+$'
     or coalesce(p_payload->>'accountStatus','Active') not in ('Active','Disabled') then
    raise exception 'Invalid enrollment details.' using errcode = '22023';
  end if;
  if (p_payload->>'creditLimit')::numeric not between 0 and 1000000000000 then
    raise exception 'Invalid credit limit.' using errcode = '22023';
  end if;
  v_payload := jsonb_build_object(
    'firstName',trim(p_payload->>'firstName'), 'lastName',trim(p_payload->>'lastName'),
    'email',lower(trim(p_payload->>'email')), 'mobile',trim(coalesce(p_payload->>'mobile','')),
    'address',trim(coalesce(p_payload->>'address','')), 'creditLimit',(p_payload->>'creditLimit')::bigint,
    'accountStatus',coalesce(p_payload->>'accountStatus','Active')
  );
  if exists(select 1 from private.command_receipts where actor_id=v_actor and request_id=p_request_id)
     and not exists(select 1 from private.customer_enrollments where actor_id=v_actor and request_id=p_request_id) then
    raise exception 'Request key was reused.' using errcode = '22023';
  end if;
  insert into private.customer_enrollments(actor_id,request_id,payload)
    values(v_actor,p_request_id,v_payload) on conflict (actor_id,request_id) do nothing;
  select * into strict v_reserved from private.customer_enrollments
    where actor_id=v_actor and request_id=p_request_id for update;
  if v_reserved.payload <> v_payload then
    raise exception 'Request key was reused with different input.' using errcode = '22023';
  end if;
  return jsonb_build_object('authUserId',v_reserved.auth_user_id);
end;
$$;
revoke all on function private.prepare_customer_enrollment(jsonb,uuid) from public,anon;
grant execute on function private.prepare_customer_enrollment(jsonb,uuid) to authenticated;

create function public.prepare_customer_enrollment(p_payload jsonb, p_request_id uuid)
returns jsonb language sql security invoker set search_path = '' as $$
  select private.prepare_customer_enrollment(p_payload,p_request_id);
$$;
revoke all on function public.prepare_customer_enrollment(jsonb,uuid) from public,anon;
grant execute on function public.prepare_customer_enrollment(jsonb,uuid) to authenticated;

create function private.complete_customer_enrollment(p_payload jsonb, p_request_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_reserved private.customer_enrollments%rowtype;
begin
  -- Revalidate staff membership and details, and hold the reservation until commit.
  perform private.prepare_customer_enrollment(p_payload,p_request_id);
  select * into strict v_reserved from private.customer_enrollments
    where actor_id=auth.uid() and request_id=p_request_id for update;
  if not exists(select 1 from auth.users where id=v_reserved.auth_user_id
       and lower(email)=v_reserved.payload->>'email' and email_confirmed_at is not null)
     or exists(select 1 from private.staff_members where user_id=v_reserved.auth_user_id) then
    raise exception 'The reserved customer Auth account is not ready.' using errcode = '22023';
  end if;
  -- Reuse all existing customer validation and transactional command idempotency.
  return private.lending_command('customer.save',
    v_reserved.payload || jsonb_build_object('authUserId',v_reserved.auth_user_id),p_request_id);
end;
$$;
revoke all on function private.complete_customer_enrollment(jsonb,uuid) from public,anon;
grant execute on function private.complete_customer_enrollment(jsonb,uuid) to authenticated;

create or replace function public.execute_lending_command(p_action text,p_payload jsonb,p_request_id uuid)
returns jsonb language sql security invoker set search_path = '' as $$
  select case when p_action='customer.enroll'
    then private.complete_customer_enrollment(p_payload,p_request_id)
    else private.lending_command(p_action,p_payload,p_request_id) end;
$$;
revoke all on function public.execute_lending_command(text,jsonb,uuid) from public,anon;
grant execute on function public.execute_lending_command(text,jsonb,uuid) to authenticated;
