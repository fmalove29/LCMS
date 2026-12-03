-- Synthetic authorization/linkage checks. Every record is rolled back.
begin;
insert into auth.users(id,aud,role,email) values
 ('90000000-0000-4000-8000-000000000001','authenticated','authenticated','enrollment-owner@integration.invalid');
insert into private.staff_members(user_id,role) values ('90000000-0000-4000-8000-000000000001','owner');
select set_config('request.jwt.claims','{"sub":"90000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
set local role authenticated;
do $$
declare
  k uuid := gen_random_uuid(); a uuid; c text; rejected boolean;
  p jsonb := '{"firstName":"Enrollment","lastName":"Test","email":"enrollment-customer@integration.invalid","creditLimit":10000,"accountStatus":"Active"}';
begin
  a := (public.prepare_customer_enrollment(p,k)->>'authUserId')::uuid;
  if (public.prepare_customer_enrollment(p,k)->>'authUserId')::uuid <> a then raise exception 'Reservation is not idempotent'; end if;
  rejected := false;
  begin perform public.prepare_customer_enrollment(p||'{"lastName":"Changed"}',k); exception when invalid_parameter_value then rejected:=true; end;
  if not rejected then raise exception 'Changed details reused a reservation'; end if;
  rejected := false;
  begin perform public.prepare_customer_enrollment(p||'{"password":"never-store-this"}',gen_random_uuid()); exception when invalid_parameter_value then rejected:=true; end;
  if not rejected then raise exception 'A password entered SQL enrollment storage'; end if;
  rejected := false;
  begin perform public.execute_lending_command('customer.enroll',p,k); exception when invalid_parameter_value then rejected:=true; end;
  if not rejected then raise exception 'Customer was created before the reserved Auth account'; end if;
  rejected := false;
  begin perform 1 from private.customer_enrollments; exception when insufficient_privilege then rejected:=true; end;
  if not rejected then raise exception 'Client read private reservations'; end if;
  perform set_config('test.enrollment_request',k::text,true);
  perform set_config('test.enrollment_auth',a::text,true);
  perform set_config('test.enrollment_payload',p::text,true);
end $$;
reset role;
insert into auth.users(id,aud,role,email,email_confirmed_at,raw_user_meta_data)
values(current_setting('test.enrollment_auth')::uuid,'authenticated','authenticated','enrollment-customer@integration.invalid',now(),'{"role":"owner"}');
set local role authenticated;
do $$
declare p jsonb := current_setting('test.enrollment_payload')::jsonb; k uuid := current_setting('test.enrollment_request')::uuid; result jsonb;
begin
  result := public.execute_lending_command('customer.enroll',p,k);
  if public.execute_lending_command('customer.enroll',p,k) <> result then raise exception 'Completion is not idempotent'; end if;
  if (select count(*) from public.customers where auth_user_id=current_setting('test.enrollment_auth')::uuid) <> 1 then raise exception 'Duplicate customer or missing Auth linkage'; end if;
  perform set_config('test.enrollment_customer',result->>'id',true);
end $$;
reset role;
do $$ begin
  if exists(select 1 from private.customer_enrollments where actor_id='90000000-0000-4000-8000-000000000001' and (payload ? 'password' or payload ? 'initialPassword'))
    or exists(select 1 from private.command_receipts where actor_id='90000000-0000-4000-8000-000000000001' and (payload ? 'password' or payload ? 'initialPassword')) then
    raise exception 'Credentials entered persisted enrollment/command data';
  end if;
end $$;
select set_config('request.jwt.claims',jsonb_build_object('sub',current_setting('test.enrollment_auth'),'role','authenticated')::text,true);
set local role authenticated;
do $$ declare rejected boolean := false; begin
  if (select count(*) from public.customers)<>1 or (select id from public.customers)<>current_setting('test.enrollment_customer') then raise exception 'Customer row isolation failed'; end if;
  begin perform public.prepare_customer_enrollment(current_setting('test.enrollment_payload')::jsonb,gen_random_uuid()); exception when insufficient_privilege then rejected:=true; end;
  if not rejected then raise exception 'Customer metadata granted staff access'; end if;
end $$;
reset role;
select set_config('request.jwt.claims','{"role":"anon"}',true);
set local role anon;
do $$ declare rejected boolean := false; begin
  begin perform public.prepare_customer_enrollment('{}',gen_random_uuid()); exception when insufficient_privilege then rejected:=true; end;
  if not rejected then raise exception 'Anonymous enrollment was allowed'; end if;
end $$;
reset role;
rollback;
